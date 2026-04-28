import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { settings } from '@/lib/schema'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/session'

export async function POST(request: NextRequest) {
  const { pin } = await request.json()

  if (!pin || typeof pin !== 'string' || pin.length !== 4) {
    return NextResponse.json({ error: 'Invalid PIN format' }, { status: 400 })
  }

  const [row] = await db.select().from(settings).where(eq(settings.key, 'pin'))

  if (!row || row.value !== pin) {
    return NextResponse.json({ error: 'Incorrect PIN' }, { status: 401 })
  }

  const session = await getSession()
  session.pinAuth = true
  await session.save()

  return NextResponse.json({ ok: true })
}
