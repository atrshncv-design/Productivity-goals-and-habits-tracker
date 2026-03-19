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

// GET - получить все уведомления пользователя
export async function GET(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const notifications = await db.notification.findMany({
      where: { userId },
      orderBy: { scheduledAt: 'desc' },
      take: 50
    })

    const unreadCount = await db.notification.count({
      where: { userId, isRead: false }
    })

    return NextResponse.json({ notifications, unreadCount })
  } catch (error) {
    console.error('Get notifications error:', error)
    return NextResponse.json({ error: 'Ошибка получения уведомлений' }, { status: 500 })
  }
}

// POST - создать уведомление
export async function POST(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const body = await request.json()
    const { type, entityId, title, message, scheduledAt } = body

    if (!title || !message || !scheduledAt) {
      return NextResponse.json({ error: 'Заполните все поля' }, { status: 400 })
    }

    const notification = await db.notification.create({
      data: {
        userId,
        type: type || 'custom',
        entityId: entityId || null,
        title,
        message,
        scheduledAt: new Date(scheduledAt),
      }
    })

    return NextResponse.json({ notification })
  } catch (error) {
    console.error('Create notification error:', error)
    return NextResponse.json({ error: 'Ошибка создания уведомления' }, { status: 500 })
  }
}

// PUT - отметить уведомление как прочитанное
export async function PUT(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const body = await request.json()
    const { id, markAllRead } = body

    if (markAllRead) {
      await db.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true }
      })
      return NextResponse.json({ success: true })
    }

    if (!id) {
      return NextResponse.json({ error: 'ID обязателен' }, { status: 400 })
    }

    await db.notification.update({
      where: { id },
      data: { isRead: true }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Update notification error:', error)
    return NextResponse.json({ error: 'Ошибка обновления уведомления' }, { status: 500 })
  }
}

// DELETE - удалить уведомление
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

    await db.notification.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete notification error:', error)
    return NextResponse.json({ error: 'Ошибка удаления уведомления' }, { status: 500 })
  }
}
