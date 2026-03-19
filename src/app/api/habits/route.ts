import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Получение токена из заголовка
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

// GET - получить все привычки пользователя
export async function GET(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const habits = await db.habit.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ habits })
  } catch (error) {
    console.error('Get habits error:', error)
    return NextResponse.json({ error: 'Ошибка получения привычек' }, { status: 500 })
  }
}

// POST - создать привычку
export async function POST(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const body = await request.json()
    const { name, icon, reminderTime, reminderDays } = body

    if (!name?.trim()) {
      return NextResponse.json({ error: 'Название обязательно' }, { status: 400 })
    }

    const habit = await db.habit.create({
      data: {
        userId,
        name: name.trim(),
        icon: icon || '🎯',
        reminderTime: reminderTime || null,
        reminderDays: reminderDays || '1,2,3,4,5,6,7',
      }
    })

    return NextResponse.json({ habit })
  } catch (error) {
    console.error('Create habit error:', error)
    return NextResponse.json({ error: 'Ошибка создания привычки' }, { status: 500 })
  }
}

// PUT - обновить привычку
export async function PUT(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const body = await request.json()
    const { id, name, icon, reminderTime, reminderDays, completedDates } = body

    // Проверяем, что привычка принадлежит пользователю
    const existingHabit = await db.habit.findFirst({
      where: { id, userId }
    })

    if (!existingHabit) {
      return NextResponse.json({ error: 'Привычка не найдена' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (name !== undefined) updateData.name = name.trim()
    if (icon !== undefined) updateData.icon = icon
    if (reminderTime !== undefined) updateData.reminderTime = reminderTime
    if (reminderDays !== undefined) updateData.reminderDays = reminderDays
    if (completedDates !== undefined) updateData.completedDates = completedDates

    const habit = await db.habit.update({
      where: { id },
      data: updateData
    })

    return NextResponse.json({ habit })
  } catch (error) {
    console.error('Update habit error:', error)
    return NextResponse.json({ error: 'Ошибка обновления привычки' }, { status: 500 })
  }
}

// DELETE - удалить привычку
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

    // Проверяем, что привычка принадлежит пользователю
    const existingHabit = await db.habit.findFirst({
      where: { id, userId }
    })

    if (!existingHabit) {
      return NextResponse.json({ error: 'Привычка не найдена' }, { status: 404 })
    }

    await db.habit.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete habit error:', error)
    return NextResponse.json({ error: 'Ошибка удаления привычки' }, { status: 500 })
  }
}
