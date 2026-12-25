import React, { useState } from 'react'
import { Button } from '@consta/uikit/Button'
import { TextField } from '@consta/uikit/TextField'
import { useUserStore } from '../stores/user'
import { student } from '../demo'

export default function Login() {
  const [email, setEmail] = useState(student.email)
  const [password, setPassword] = useState('')
  const login = useUserStore((state) => state.login)
  const loading = useUserStore((state) => state.loading)
  const error = useUserStore((state) => state.error)
  return (
    <main className="login">
      <article>
        <strong>StudyFlow</strong>
        <h1>
          Планируйте учёбу
          <br />в своём темпе
        </h1>
        Задания и сроки в одном учебном пространстве.
      </article>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault()
          login(email, password)
        }}
      >
        <h2>Вход в аккаунт</h2>
        <p>Учебное пространство StudyFlow</p>
        <TextField
          label="Электронная почта"
          type="email"
          value={email}
          onChange={(value) => setEmail(value ?? '')}
        />
        <TextField
          type="password"
          label="Пароль"
          value={password}
          onChange={(value) => setPassword(value ?? '')}
        />
        {error && <p role="alert">{error}</p>}
        <Button
          type="submit"
          width="full"
          label="Войти"
          disabled={loading || !email || !password}
        />
      </form>
    </main>
  )
}
