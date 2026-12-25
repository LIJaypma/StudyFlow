export const student = {
  id: 1,
  name: 'Дмитрий Волков',
  email: 'd.volkov@example.org',
}

export function deadline(days, time = '18:00') {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}T${time}`
}

export const examples = [
  {
    title: 'Сдать конспект лекции',
    subject: 'Философия',
    due: deadline(-1),
    priority: 'Высокий',
    minutes: 30,
    description: '',
    done: false,
  },
  {
    title: 'Лабораторная работа №5',
    subject: 'Программирование',
    due: deadline(0, '23:59'),
    priority: 'Высокий',
    minutes: 45,
    description: 'Проверить код и оформить отчёт.',
    done: false,
  },
  {
    title: 'Решить задачи №1–10',
    subject: 'Высшая математика',
    due: deadline(1),
    priority: 'Средний',
    minutes: 60,
    description: '',
    done: false,
  },
  {
    title: 'Подготовить презентацию',
    subject: 'Английский язык',
    due: deadline(3),
    priority: 'Средний',
    minutes: 90,
    description: '',
    done: true,
  },
]
