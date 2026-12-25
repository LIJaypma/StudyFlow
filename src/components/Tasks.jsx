import React from 'react'
import { useTasksStore } from '../stores/tasks'
import { Link } from 'react-router-dom'

function taskStatus(task) {
  const now = new Date()
  const due = new Date(task.due)
  if (task.done) return { label: 'Выполнено', color: 'green' }
  if (due < now) return { label: 'Просрочено', color: 'red' }
  if (due.toDateString() === now.toDateString()) {
    return { label: 'Сегодня', color: '' }
  }
  return { label: 'В плане', color: '' }
}

function compareTasks(a, b) {
  if (a.done === b.done) return a.due.localeCompare(b.due)
  if (a.done) return 1
  return -1
}

export default function Tasks() {
  const tasks = useTasksStore((state) => state.tasks)
  const toggle = useTasksStore((state) => state.toggle)
  const remove = useTasksStore((state) => state.remove)
  const loading = useTasksStore((state) => state.loading)
  const sorted = [...tasks].sort(compareTasks)

  function confirmDelete(task) {
    if (confirm('Удалить «' + task.title + '»?')) {
      remove(task.id)
    }
  }

  return (
    <>
      <header>
        <div>
          <h1>Органайзер</h1>Задания текущего семестра
        </div>
        <Link className="primary" to="/tasks/new">
          ＋ Добавить задачу
        </Link>
      </header>
      <section className="card">
        <h2>Мои задачи</h2>
        <div className="row legend">
          <span />
          Задание<span>Срок сдачи</span>
          <span>Статус</span>
          <span>Приоритет</span>
        </div>
        {sorted.map((task) => {
          const status = taskStatus(task)
          return (
            <div key={task.id} className="row">
              <input
                aria-label={'Выполнено: ' + task.title}
                type="checkbox"
                checked={task.done}
                disabled={loading}
                onChange={() => toggle(task)}
              />
              <div>
                <Link className="title" to={'/tasks/' + task.id}>
                  {task.title}
                </Link>
                <small>
                  {task.subject} · {task.minutes} мин
                </small>
              </div>
              <span>
                {new Date(task.due).toLocaleString('ru', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <b className={status.color}>{status.label}</b>
              <span>{task.priority}</span>
              <button
                className="delete"
                disabled={loading}
                onClick={() => confirmDelete(task)}
              >
                Удалить
              </button>
            </div>
          )
        })}
        {!tasks.length && !loading && (
          <p>Пока нет задач. Добавьте первое задание.</p>
        )}
      </section>
      <p>
        Нажмите на название, чтобы изменить задачу. Галочка отмечает выполнение.
      </p>
    </>
  )
}
