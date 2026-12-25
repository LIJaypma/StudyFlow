import React from 'react'
import { Link } from 'react-router-dom'
import { useUserStore } from '../stores/user'
import { useTasksStore } from '../stores/tasks'

export function Home() {
  const user = useUserStore((state) => state.user)
  const tasks = useTasksStore((state) => state.tasks)
  const active = tasks
    .filter((task) => !task.done)
    .sort((a, b) => a.due.localeCompare(b.due))
  const completed = tasks.length - active.length
  return (
    <>
      <h1>Добрый день, {user.name.split(' ')[0]}!</h1>
      <p>Учебный план на семестр</p>
      <section className="card">
        <h2>
          Выполнено {completed} из {tasks.length} заданий
        </h2>
        <progress
          value={completed}
          max={tasks.length || 1}
        />
        <h2>Ближайшие сроки</h2>
        {active.slice(0, 3).map((task) => (
          <p key={task.id}>
            <Link to={'/tasks/' + task.id}>{task.title}</Link> ·{' '}
            {new Date(task.due).toLocaleString('ru')}
          </p>
        ))}
        {!active.length && <p>Нет открытых заданий</p>}
        <Link className="primary" to="/tasks">
          Все задачи
        </Link>
      </section>
    </>
  )
}

export function Profile() {
  const user = useUserStore((state) => state.user)
  const tasks = useTasksStore((state) => state.tasks)
  const subjects = []
  for (const task of tasks) {
    if (!subjects.includes(task.subject)) subjects.push(task.subject)
  }
  return (
    <section className="card">
      <h1>Личный кабинет</h1>
      <p>{user.name}</p>
      <p>{user.email}</p>
      <h2>Предметы из моих задач</h2>
      {subjects.map((name) => (
        <p key={name}>{name}</p>
      ))}
    </section>
  )
}

export function Missing() {
  return (
    <main>
      <h1>404 · Страница не найдена</h1>
      <p>Проверьте адрес. Возможно, задача была удалена.</p>
      <Link to="/">На главную</Link>
    </main>
  )
}
