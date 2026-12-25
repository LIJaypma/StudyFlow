import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto'
import { student, examples } from '../src/demo.js'

const db = new DatabaseSync(
  fileURLToPath(new URL('./studyflow.sqlite', import.meta.url)),
)
db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
const insert = db.prepare(
  'INSERT INTO tasks(userId,title,subject,due,priority,minutes,description,done) VALUES(?,?,?,?,?,?,?,?)',
)
function fields(task) {
  return [
    task.title.trim(),
    task.subject.trim(),
    task.due,
    task.priority,
    task.minutes,
    task.description,
    Number(task.done),
  ]
}
function asTask(row) {
  return { ...row, done: Boolean(row.done) }
}

// При повторном запуске не меняем пароли и не возвращаем удалённые задачи.
if (!db.prepare('SELECT id FROM users LIMIT 1').get()) {
  const password = process.env.STUDYFLOW_DEMO
  if (!password?.trim()) {
    throw new Error('Для первого запуска задайте STUDYFLOW_DEMO по инструкции в README.')
  }

  const users = [student, { id: 2, name: 'Анна Орлова', email: 'anna@example.org' }]
  const addUser = db.prepare(
    'INSERT INTO users (id, name, email, salt, passwordHash) VALUES (?, ?, ?, ?, ?)',
  )
  db.exec('BEGIN')
  for (const user of users) {
    const salt = randomBytes(16).toString('hex')
    const hash = scryptSync(password, salt, 64).toString('hex')
    addUser.run(user.id, user.name, user.email, salt, hash)
  }
  for (const task of examples) insert.run(student.id, ...fields(task))
  db.exec('COMMIT')
}

const sessionDuration = 8 * 60 * 60 * 1000

function readToken(cookieHeader = '') {
  for (const cookie of cookieHeader.split(';')) {
    const pair = cookie.trim()
    if (pair.startsWith('sf=')) return pair.slice(3)
  }
}

function passwordMatches(user, password) {
  if (!user || typeof password !== 'string') return false
  const hash = scryptSync(password, user.salt, 64)
  return timingSafeEqual(hash, Buffer.from(user.passwordHash, 'hex'))
}

const app = express()
const sessions = new Map()
app.use(express.json({ limit: '32kb' }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.method !== 'GET' && !req.is('application/json'))
    return res.status(415).json({ error: 'Ожидается JSON' })
  req.token = readToken(req.headers.cookie)
  next()
})

app.post('/api/login', (req, res) => {
  const { email, password } = req.body || {}
  const address = typeof email === 'string' ? email.trim().toLowerCase() : ''
  const account = db.prepare('SELECT * FROM users WHERE email = ?').get(address)
  if (!passwordMatches(account, password)) {
    return res.status(401).json({ error: 'Неверная почта или пароль' })
  }

  sessions.delete(req.token)
  const token = randomBytes(32).toString('hex')
  const user = { id: account.id, name: account.name, email: account.email }
  sessions.set(token, { user, expires: Date.now() + sessionDuration })
  res.cookie('sf', token, {
    httpOnly: true,
    sameSite: 'strict',
    maxAge: sessionDuration,
  })
  res.json(user)
})

app.post('/api/logout', (req, res) => {
  sessions.delete(req.token)
  res.clearCookie('sf').json({ ok: true })
})

app.use('/api', (req, res, next) => {
  const session = sessions.get(req.token)
  if (!session || session.expires <= Date.now()) {
    sessions.delete(req.token)
    return res.status(401).json({ error: 'Сеанс завершён. Войдите снова.' })
  }
  req.user = session.user
  next()
})

app.get('/api/me', (req, res) => res.json(req.user))
app.get('/api/tasks', (req, res) => {
  const rows = db.prepare('SELECT * FROM tasks WHERE userId = ? ORDER BY id').all(req.user.id)
  res.json(rows.map(asTask))
})

const allowedFields = ['title', 'subject', 'due', 'priority', 'minutes', 'description', 'done']

function validDeadline(value) {
  if (typeof value !== 'string' || value.length !== 16) return false
  // Сравнение отсекает несуществующие даты вроде 30 февраля.
  const date = new Date(value + 'Z')
  if (Number.isNaN(date.getTime())) return false
  return date.toISOString().slice(0, 16) === value
}

function validTask(task) {
  if (typeof task.title !== 'string' || !task.title.trim() || task.title.length > 120) return false
  if (typeof task.subject !== 'string' || !task.subject.trim() || task.subject.length > 80) return false
  if (typeof task.description !== 'string' || task.description.length > 1500) return false
  if (typeof task.done !== 'boolean') return false
  if (!Number.isInteger(task.minutes) || task.minutes < 1 || task.minutes > 10080) return false
  if (!['Низкий', 'Средний', 'Высокий'].includes(task.priority)) return false
  return validDeadline(task.due)
}

function checkFields(req, res, next) {
  const keys = Object.keys(req.body || {})
  if (keys.length === 0 || keys.some((key) => !allowedFields.includes(key))) {
    return res.status(400).json({ error: 'Проверьте поля задачи и срок сдачи.' })
  }
  next()
}

function findTask(id, userId) {
  const row = db.prepare('SELECT * FROM tasks WHERE id = ? AND userId = ?').get(id, userId)
  if (!row) return null
  return asTask(row)
}

app.post('/api/tasks', checkFields, (req, res) => {
  const task = { description: '', done: false, ...req.body }
  if (!validTask(task)) {
    return res.status(400).json({ error: 'Проверьте поля задачи и срок сдачи.' })
  }

  const result = insert.run(req.user.id, ...fields(task))
  res.status(201).json(findTask(result.lastInsertRowid, req.user.id))
})

// До изменения или удаления ищем запись только среди задач текущего пользователя.
app.use('/api/tasks/:id', (req, res, next) => {
  const task = findTask(req.params.id, req.user.id)
  if (!task) {
    return res.status(404).json({ error: 'Задача не найдена. Обновите список.' })
  }
  req.task = task
  next()
})

app.patch('/api/tasks/:id', checkFields, (req, res) => {
  // При смене статуса клиент присылает только done. Остальные поля берём из БД.
  const task = { ...req.task, ...req.body }
  if (!validTask(task)) {
    return res.status(400).json({ error: 'Проверьте поля задачи и срок сдачи.' })
  }

  db.prepare(`
    UPDATE tasks
    SET title = ?, subject = ?, due = ?, priority = ?, minutes = ?, description = ?, done = ?
    WHERE id = ? AND userId = ?
  `).run(...fields(task), task.id, req.user.id)
  res.json(findTask(task.id, req.user.id))
})

app.delete('/api/tasks/:id', (req, res) => {
  db.prepare('DELETE FROM tasks WHERE id=? AND userId=?').run(
    req.task.id,
    req.user.id,
  )
  res.json({ id: req.task.id })
})

app.use((req, res) => res.status(404).json({ error: 'Адрес не найден' }))
app.use((err, req, res, next) =>
  res.status(err.status || 500).json({ error: 'Ошибка обработки запроса' }),
)
app.listen(3100, '127.0.0.1', () =>
  console.log('StudyFlow API · http://127.0.0.1:3100'),
)
