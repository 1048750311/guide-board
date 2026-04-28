import { NextRequest, NextResponse } from 'next/server'
import { put, list, del } from '@vercel/blob'
import { getSession } from '@/lib/session'

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await request.formData()
  const file = formData.get('file') as File | null

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ error: 'Only images allowed' }, { status: 400 })
  }

  const blob = await put(file.name, file, { access: 'public' })
  return NextResponse.json({ url: blob.url }, { status: 201 })
}

export async function GET() {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { blobs } = await list()
  return NextResponse.json(blobs.map(b => ({ url: b.url, pathname: b.pathname, size: b.size })))
}

export async function DELETE(request: NextRequest) {
  const session = await getSession()
  if (!session.adminAuth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { url } = await request.json()
  if (!url) return NextResponse.json({ error: 'url required' }, { status: 400 })

  await del(url)
  return NextResponse.json({ ok: true })
}
