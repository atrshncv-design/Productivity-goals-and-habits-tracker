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

// GET - получить все цели пользователя
export async function GET(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const goals = await db.goal.findMany({
      where: { userId },
      orderBy: { deadline: 'asc' }
    })

    return NextResponse.json({ goals })
  } catch (error) {
    console.error('Get goals error:', error)
    return NextResponse.json({ error: 'Ошибка получения целей' }, { status: 500 })
  }
}

// POST - создать цель
export async function POST(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const body = await request.json()
    const { title, description, deadline, reminderTime } = body

    if (!title?.trim() || !deadline) {
      return NextResponse.json({ error: 'Название и дедлайн обязательны' }, { status: 400 })
    }

    const goal = await db.goal.create({
      data: {
        userId,
        title: title.trim(),
        description: description || null,
        deadline: new Date(deadline),
        reminderTime: reminderTime || null,
      }
    })

    return NextResponse.json({ goal })
  } catch (error) {
    console.error('Create goal error:', error)
    return NextResponse.json({ error: 'Ошибка создания цели' }, { status: 500 })
  }
}

// PUT - обновить цель
export async function PUT(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const body = await request.json()
    const { id, title, description, deadline, reminderTime, progress, status } = body

    const existingGoal = await db.goal.findFirst({
      where: { id, userId }
    })

    if (!existingGoal) {
      return NextResponse.json({ error: 'Цель не найдена' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (title !== undefined) updateData.title = title.trim()
    if (description !== undefined) updateData.description = description
    if (deadline !== undefined) updateData.deadline = new Date(deadline)
    if (reminderTime !== undefined) updateData.reminderTime = reminderTime
    if (progress !== undefined) updateData.progress = Math.min(100, Math.max(0, progress))
    if (status !== undefined) updateData.status = status

    const goal = await db.goal.update({
      where: { id },
      data: updateData
    })

    return NextResponse.json({ goal })
  } catch (error) {
    console.error('Update goal error:', error)
    return NextResponse.json({ error: 'Ошибка обновления цели' }, { status: 500 })
  }
}

// DELETE - удалить цель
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

    const existingGoal = await db.goal.findFirst({
      where: { id, userId }
    })

    if (!existingGoal) {
      return NextResponse.json({ error: 'Цель не найдена' }, { status: 404 })
    }

    await db.goal.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete goal error:', error)
    return NextResponse.json({ error: 'Ошибка удаления цели' }, { status: 500 })
  }
}
