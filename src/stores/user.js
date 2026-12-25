import { create } from 'zustand'
import { request } from '../services/api'
import { useTasksStore } from './tasks'

async function loadTasks() {
  const tasks = await request('tasks')
  useTasksStore.setState({ tasks, error: '' })
}

export const useUserStore = create((set, get) => ({
  user: null,
  checking: true,
  loading: false,
  error: '',

  async restoreSession() {
    try {
      const user = await request('me')
      await loadTasks()
      set({ user })
    } catch (error) {
      // При первом открытии сайта отсутствие сеанса ожидаемо.
      if (error.status !== 401) set({ error: error.message })
    } finally {
      set({ checking: false })
    }
  },

  async login(email, password) {
    if (get().loading) return
    set({ loading: true, error: '' })
    try {
      const user = await request('login', 'POST', { email, password })
      await loadTasks()
      set({ user })
    } catch (error) {
      set({ error: error.message })
    } finally {
      set({ loading: false })
    }
  },

  async logout() {
    if (useTasksStore.getState().loading) return
    useTasksStore.setState({ loading: true, error: '' })
    try {
      await request('logout', 'POST', {})
      useTasksStore.setState({ tasks: [] })
      set({ user: null, error: '' })
    } catch (error) {
      useTasksStore.setState({ error: error.message })
    } finally {
      useTasksStore.setState({ loading: false })
    }
  },
}))
