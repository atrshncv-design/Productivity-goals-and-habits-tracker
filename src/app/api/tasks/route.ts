import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

async function getUserId(request: NextRequest): Promise<string | null> {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return null

  const session = await db.session.findUnique({
    where: { token },
    select: { userId: true, expiresAt: true }
  })

  if (!session || session.expiresAt < new Date()) return null
  return session.userId
}

// GET - получить все задачи пользователя
export async function GET(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const tasks = await db.task.findMany({
      where: { userId },
      orderBy: [
        { completed: 'asc' },
        { priority: 'desc' },
        { dueDate: 'asc' }
      ]
    })

    return NextResponse.json({ tasks })
  } catch (error) {
    console.error('Get tasks error:', error)
    return NextResponse.json({ error: 'Ошибка получения задач' }, { status: 500 })
  }
}

// POST - создать задачу
export async function POST(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const body = await request.json()
    const { title, description, priority, dueDate, dueTime, reminderTime } = body

    if (!title?.trim()) {
      return NextResponse.json({ error: 'Название обязательно' }, { status: 400 })
    }

    const task = await db.task.create({
      data: {
        userId,
        title: title.trim(),
        description: description || null,
        priority: priority || 'medium',
        dueDate: dueDate ? new Date(dueDate) : null,
        dueTime: dueTime || null,
        reminderTime: reminderTime || null,
      }
    })

    return NextResponse.json({ task })
  } catch (error) {
    console.error('Create task error:', error)
    return NextResponse.json({ error: 'Ошибка создания задачи' }, { status: 500 })
  }
}

// PUT - обновить задачу
export async function PUT(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const body = await request.json()
    const { id, title, description, priority, dueDate, dueTime, reminderTime, completed } = body

    const existingTask = await db.task.findFirst({
      where: { id, userId }
    })

    if (!existingTask) {
      return NextResponse.json({ error: 'Задача не найдена' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (title !== undefined) updateData.title = title.trim()
    if (description !== undefined) updateData.description = description
    if (priority !== undefined) updateData.priority = priority
    if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null
    if (dueTime !== undefined) updateData.dueTime = dueTime
    if (reminderTime !== undefined) updateData.reminderTime = reminderTime
    if (completed !== undefined) {
      updateData.completed = completed
      updateData.completedAt = completed ? new Date() : null
    }

    const task = await db.task.update({
      where: { id },
      data: updateData
    })

    return NextResponse.json({ task })
  } catch (error) {
    console.error('Update task error:', error)
    return NextResponse.json({ error: 'Ошибка обновления задачи' }, { status: 500 })
  }
}

// DELETE - удалить задачу
export async function DELETE(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'ID обязателен' }, { status: 400 })
    }

    const existingTask = await db.task.findFirst({
      where: { id, userId }
    })

    if (!existingTask) {
      return NextResponse.json({ error: 'Задача не найдена' }, { status: 404 })
    }

    await db.task.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete task error:', error)
    return NextResponse.json({ error: 'Ошибка удаления задачи' }, { status: 500 })
  }
}
