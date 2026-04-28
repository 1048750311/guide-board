import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { settings } from '@/lib/schema'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/session'

export async function POST(request: NextRequest) {
  const { password } = await request.json()

  if (!password || typeof password !== 'string') {
    return NextResponse.json({ error: 'Password required' }, { status: 400 })
  }

  const [row] = await db.select().from(settings).where(eq(settings.key, 'admin_password'))

  if (!row || row.value !== password) {
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 })
  }

  const session = await getSession()
  session.adminAuth = true
  session.pinAuth = true
  await session.save()

  return NextResponse.json({ ok: true })
}
