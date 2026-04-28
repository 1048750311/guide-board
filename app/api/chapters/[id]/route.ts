import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { chapters } from '@/lib/schema'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/session'

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = Number(params.id)
  const { title, icon, sort } = await request.json()

  const [row] = await db.update(chapters)
    .set({ ...(title && { title }), ...(icon && { icon }), ...(sort !== undefined && { sort }) })
    .where(eq(chapters.id, id))
    .returning()

  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(row)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = Number(params.id)
  const [row] = await db.delete(chapters).where(eq(chapters.id, id)).returning()
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(row)
}
