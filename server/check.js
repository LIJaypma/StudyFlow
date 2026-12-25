// Проверка на локальном API. Удаляется только созданная этим запуском задача.
import assert from 'node:assert/strict'
const base = 'http://127.0.0.1:3100/api/'
async function send(path, method, body, cookie, expected) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', cookie: cookie || '' },
    body: JSON.stringify(body),
  })
  assert.equal(res.status, expected, method + ' ' + path)
  console.log(method, path, res.status)
  if (path === 'login') return res.headers.get('set-cookie').split(';')[0]
  return res.json()
}
const password = process.env.STUDYFLOW_DEMO
if (!password) throw Error('Укажите пароль в переменной STUDYFLOW_DEMO')
await send('tasks', 'GET', undefined, '', 401)
const ownerCookie = await send(
  'login',
  'POST',
  { email: 'd.volkov@example.org', password },
  '',
  200,
)
const otherCookie = await send(
  'login',
  'POST',
  { email: 'anna@example.org', password },
  '',
  200,
)
const task = await send(
  'tasks',
  'POST',
  {
    title: 'Проверка API',
    subject: 'Базы данных',
    minutes: 45,
    priority: 'Средний',
    due: '2027-01-15T12:00',
  },
  ownerCookie,
  201,
)
const path = 'tasks/' + task.id
try {
  const otherTasks = await send('tasks', 'GET', undefined, otherCookie, 200)
  assert.equal(otherTasks.some((item) => item.id === task.id), false)
  await send(path, 'PATCH', { userId: 2 }, ownerCookie, 400)
  await send(path, 'PATCH', { due: '2027-02-30T12:00' }, ownerCookie, 400)
  await send(path, 'PATCH', { done: true }, otherCookie, 404)
  await send(path, 'DELETE', {}, otherCookie, 404)
  await send(path, 'PATCH', { minutes: 0 }, ownerCookie, 400)
  const edited = await send(path, 'PATCH', { minutes: 60 }, ownerCookie, 200)
  assert.equal(edited.minutes, 60)
  const updated = await send(path, 'PATCH', { done: true }, ownerCookie, 200)
  assert.equal(updated.done, true)
  assert.equal(updated.minutes, 60)
  const tasks = await send('tasks', 'GET', undefined, ownerCookie, 200)
  assert.deepEqual(
    tasks.find((t) => t.id === task.id),
    updated,
  )
} finally {
  await send(path, 'DELETE', {}, ownerCookie, 200)
  for (const token of [ownerCookie, otherCookie]) await send('logout', 'POST', {}, token, 200)
}
console.log('Проверка API пройдена')
