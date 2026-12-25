import React from 'react'
import { createRoot } from 'react-dom/client'
import { Theme, presetGpnDefault } from '@consta/uikit/Theme'
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
  Outlet,
  useParams,
  useNavigate,
} from 'react-router-dom'
import { useUserStore } from './stores/user'
import { useTasksStore } from './stores/tasks'
import Tasks from './components/Tasks'
import Editor from './components/Editor'
import Login from './pages/Login'
import { Home, Profile, Missing } from './pages/Cabinet'
import './style.css'

function Protected() {
  const user = useUserStore((state) => state.user)
  const logout = useUserStore((state) => state.logout)
  const loading = useTasksStore((state) => state.loading)
  const error = useTasksStore((state) => state.error)
  if (!user) return <Navigate to="/login" replace />
  return (
    <div className="shell">
      <aside>
        <strong>
          <i>◇</i> StudyFlow
        </strong>
        <small>Моя учёба</small>
        <NavLink to="/">Главная</NavLink>
        <NavLink to="/tasks">Органайзер</NavLink>
        <NavLink to="/profile">Профиль</NavLink>
        <button className="light" onClick={logout} disabled={loading}>
          Выйти
        </button>
      </aside>
      <main>
        <header className="bar">
          {new Date().toLocaleDateString('ru', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
          <b>{user.name}</b>
        </header>
        {loading && <p role="status">Обмен данными…</p>}
        {error && <p role="alert">{error}</p>}
        <Outlet />
      </main>
    </div>
  )
}

function TaskPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const tasks = useTasksStore((state) => state.tasks)
  const task = tasks.find((item) => String(item.id) === id)
  if (id && !task) return <Missing />
  return (
    <Editor key={id || 'new'} task={task} close={() => navigate('/tasks')} />
  )
}

function App() {
  const checking = useUserStore((state) => state.checking)
  const user = useUserStore((state) => state.user)
  if (checking) return <main>Проверяем вход…</main>
  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route element={<Protected />}>
        <Route path="/" element={<Home />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/tasks/new" element={<TaskPage />} />
        <Route path="/tasks/:id" element={<TaskPage />} />
      </Route>
      <Route path="*" element={<Missing />} />
    </Routes>
  )
}

useUserStore.getState().restoreSession()
createRoot(document.getElementById('root')).render(
  <Theme preset={presetGpnDefault}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </Theme>,
)
