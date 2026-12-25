import { create } from 'zustand'
import { request } from '../services/api'

export const useTasksStore = create((set, get) => {
  // Пока сервер не ответил, повторное нажатие не отправит второй запрос.
  async function send(method, path, body) {
    if (get().loading) return null
    set({ loading: true, error: '' })
    try {
      return await request(path, method, body)
    } catch (error) {
      set({ error: error.message })
      return null
    } finally {
      set({ loading: false })
    }
  }

  return {
    tasks: [],
    loading: false,
    error: '',

    async add(fields) {
      const created = await send('POST', 'tasks', fields)
      if (!created) return false

      set({ tasks: [...get().tasks, created] })
      return true
    },

    async edit(id, fields) {
      const updated = await send('PATCH', 'tasks/' + id, fields)
      if (!updated) return false

      const tasks = get().tasks.map((task) => {
        if (task.id === id) return updated
        return task
      })
      set({ tasks })
      return true
    },

    toggle(task) {
      return get().edit(task.id, { done: !task.done })
    },

    async remove(id) {
      const deleted = await send('DELETE', 'tasks/' + id, {})
      if (!deleted) return false

      const tasks = get().tasks.filter((task) => task.id !== id)
      set({ tasks })
      return true
    },
  }
})
