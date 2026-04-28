import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { steps } from '@/lib/schema'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/session'

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = Number(params.id)
  const { content, imageUrl, sort } = await request.json()

  const [row] = await db.update(steps)
    .set({
      ...(content && { content }),
      ...(imageUrl !== undefined && { imageUrl }),
      ...(sort !== undefined && { sort }),
    })
    .where(eq(steps.id, id))
    .returning()

  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(row)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = Number(params.id)
  const [row] = await db.delete(steps).where(eq(steps.id, id)).returning()
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(row)
}
