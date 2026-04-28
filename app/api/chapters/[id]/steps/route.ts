import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { steps } from '@/lib/schema'
import { eq, asc } from 'drizzle-orm'
import { getSession } from '@/lib/session'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const chapterId = Number(params.id)
  const rows = await db.select().from(steps)
    .where(eq(steps.chapterId, chapterId))
    .orderBy(asc(steps.sort))
  return NextResponse.json(rows)
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const chapterId = Number(params.id)
  const { content, imageUrl, sort } = await request.json()
  if (!content) return NextResponse.json({ error: 'content required' }, { status: 400 })

  const [row] = await db.insert(steps).values({
    chapterId,
    content,
    imageUrl: imageUrl ?? null,
    sort: sort ?? 0,
  }).returning()
  return NextResponse.json(row, { status: 201 })
}
