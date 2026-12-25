import React, { useState } from 'react'
import { deadline } from '../demo'
import { useTasksStore } from '../stores/tasks'

export default function Editor({ task, close }) {
  const add = useTasksStore((state) => state.add)
  const edit = useTasksStore((state) => state.edit)
  const loading = useTasksStore((state) => state.loading)
  const [title, setTitle] = useState(task?.title || '')
  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const fields = {
      title: title.trim(),
      subject: form.get('subject').trim(),
      due: form.get('due'),
      priority: form.get('priority'),
      minutes: Number(form.get('minutes')),
      description: form.get('description'),
    }

    let saved
    if (task) {
      saved = await edit(task.id, fields)
    } else {
      saved = await add(fields)
    }
    if (saved) close()
  }
  return (
    <form className="card editor" onSubmit={submit}>
      <h2>{task ? 'Изменить задачу' : 'Новая задача'}</h2>
      <label>
        Название
        <input
          required
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label>
        Предмет
        <input
          required
          pattern=".*\S.*"
          maxLength={80}
          name="subject"
          defaultValue={task?.subject}
        />
      </label>
      <label>
        Срок сдачи
        <input
          required
          type="datetime-local"
          name="due"
          defaultValue={task?.due || deadline(1)}
        />
      </label>
      <label>
        Приоритет
        <select name="priority" defaultValue={task?.priority || 'Средний'}>
          <option>Высокий</option>
          <option>Средний</option>
          <option>Низкий</option>
        </select>
      </label>
      <label>
        Планируемое время, мин
        <input
          name="minutes"
          required
          type="number"
          min="1"
          max="10080"
          defaultValue={task?.minutes || 45}
        />
      </label>
      <label>
        Описание
        <textarea
          name="description"
          maxLength={1500}
          defaultValue={task?.description}
        />
      </label>
      <footer>
        <button type="button" className="light" onClick={close}>
          Отмена
        </button>
        <button disabled={loading || !title.trim()}>
          {task ? 'Сохранить' : 'Создать задачу'}
        </button>
      </footer>
    </form>
  )
}
