import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { settings, chapters, steps } from '@/lib/schema'

export async function GET() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Only in development' }, { status: 403 })
  }

  await db.insert(settings).values([
    { key: 'pin', value: '1234' },
    { key: 'admin_password', value: 'admin' },
  ]).onConflictDoNothing()

  const [ch] = await db.insert(chapters).values({
    title: '服务器维护',
    icon: '🖥',
    sort: 0,
  }).returning()

  await db.insert(steps).values([
    { chapterId: ch.id, sort: 0, content: '登录服务器控制台，检查运行状态。', imageUrl: null },
    { chapterId: ch.id, sort: 1, content: '执行 `systemctl status` 查看各服务状态。', imageUrl: null },
  ])

  return NextResponse.json({ ok: true, message: 'Seed complete' })
}
