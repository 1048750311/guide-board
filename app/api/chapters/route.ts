import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { chapters } from '@/lib/schema'
import { asc } from 'drizzle-orm'
import { getSession } from '@/lib/session'

export async function GET() {
  const rows = await db.select().from(chapters).orderBy(asc(chapters.sort))
  return NextResponse.json(rows)
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { title, icon, sort } = await request.json()
  if (!title) return NextResponse.json({ error: 'title required' }, { status: 400 })

  const [row] = await db.insert(chapters).values({ title, icon: icon ?? '📄', sort: sort ?? 0 }).returning()
  return NextResponse.json(row, { status: 201 })
}
