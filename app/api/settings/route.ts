import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { settings } from '@/lib/schema'
import { getSession } from '@/lib/session'

export async function GET() {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rows = await db.select().from(settings)
  const result: Record<string, string> = {}
  rows.forEach(r => { result[r.key] = r.value })
  return NextResponse.json(result)
}

export async function PUT(request: NextRequest) {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json() as Record<string, string>

  for (const [key, value] of Object.entries(body)) {
    if (!['pin', 'admin_password'].includes(key)) continue
    await db.insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } })
  }

  return NextResponse.json({ ok: true })
}
