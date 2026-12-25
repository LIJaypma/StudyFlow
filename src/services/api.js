export async function request(path, method = 'GET', body) {
  let res
  try {
    res = await fetch('/api/' + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    })
  } catch {
    throw new Error('Сервер недоступен. Проверьте подключение.')
  }
  let data
  try {
    data = await res.json()
  } catch {
    // При остановленном API прокси Vite может вернуть пустой ответ.
    throw new Error('Сервер недоступен. Проверьте запуск API.')
  }
  if (!res.ok) {
    const error = new Error(
      data?.error || 'Сервер недоступен. Проверьте запуск API.',
    )
    error.status = res.status
    throw error
  }
  return data
}
