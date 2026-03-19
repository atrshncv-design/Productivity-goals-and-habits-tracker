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

// PUT - обновить настройки пользователя
export async function PUT(request: NextRequest) {
  try {
    const userId = await getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    const body = await request.json()
    const { name, avatar, timezone, notificationsEnabled } = body

    const updateData: Record<string, unknown> = {}
    if (name !== undefined) updateData.name = name
    if (avatar !== undefined) updateData.avatar = avatar
    if (timezone !== undefined) updateData.timezone = timezone
    if (notificationsEnabled !== undefined) updateData.notificationsEnabled = notificationsEnabled

    const user = await db.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        timezone: true,
        notificationsEnabled: true,
      }
    })

    return NextResponse.json({ user })
  } catch (error) {
    console.error('Update user error:', error)
    return NextResponse.json({ error: 'Ошибка обновления профиля' }, { status: 500 })
  }
}
