# IT 维护手册公告板 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个 Next.js 14 + Vercel 全栈公告板，IT 团队用 4 位 PIN 访问只读手册，管理员通过后台编辑章节、步骤和图片。

**Architecture:** Next.js App Router 承载前后端，API Route Handlers 处理数据操作，Drizzle ORM 连接 Vercel Postgres，图片存 Vercel Blob，iron-session 加密 cookie 做认证，middleware.ts 在服务端拦截未授权请求。

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, Drizzle ORM, @vercel/postgres, @vercel/blob, iron-session, react-markdown

---

### Task 1: Scaffold 项目

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`
- Create: `app/layout.tsx`, `app/globals.css`
- Create: `.env.local`, `.gitignore`

- [ ] **Step 1: 初始化 Next.js 项目**

```bash
cd /c/Users/admin/Desktop/SELF/bulletin-board
npx create-next-app@14 . --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*" --yes
```

Expected: 生成 Next.js 14 项目骨架，包含 `app/`、`public/`、`package.json`。

- [ ] **Step 2: 安装依赖**

```bash
npm install iron-session @vercel/postgres @vercel/blob drizzle-orm drizzle-kit react-markdown
```

Expected: `node_modules/` 中出现以上包，无报错。

- [ ] **Step 3: 创建 `.env.local`**

```bash
cat > .env.local << 'EOF'
# Vercel Postgres (本地开发时填入 Neon 连接串)
POSTGRES_URL="postgres://placeholder"
POSTGRES_URL_NON_POOLING="postgres://placeholder"

# Vercel Blob
BLOB_READ_WRITE_TOKEN="placeholder"

# iron-session 加密密钥（随机 32 位字符串）
SESSION_SECRET="change-me-to-a-random-32-char-string!!"
EOF
```

- [ ] **Step 4: 更新 `.gitignore`，确保 `.env.local` 被忽略**

在 `.gitignore` 末尾确认存在（create-next-app 通常已加）：
```
.env.local
.env*.local
```

- [ ] **Step 5: 替换 `app/globals.css`，设置深色基础样式**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --bg-primary: #0d1117;
  --bg-secondary: #111827;
  --bg-card: #161b22;
  --border: #21262d;
  --text-primary: #e2e8f0;
  --text-muted: #6b7280;
  --accent: #3b82f6;
}

body {
  background-color: var(--bg-primary);
  color: var(--text-primary);
}
```

- [ ] **Step 6: 替换 `app/layout.tsx`**

```tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'IT 维护手册',
  description: 'IT 团队内部维护手册',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh">
      <body className="min-h-screen bg-[#0d1117] text-slate-200 antialiased">
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 7: 验证项目能启动**

```bash
npm run dev
```

Expected: `http://localhost:3000` 可访问，显示 Next.js 默认页面，无 TypeScript 报错。

- [ ] **Step 8: 停止 dev server，提交**

```bash
git add -A
git commit -m "feat: scaffold Next.js 14 project with Tailwind"
```

---

### Task 2: 数据库 Schema + Drizzle 配置

**Files:**
- Create: `lib/schema.ts`
- Create: `lib/db.ts`
- Create: `drizzle.config.ts`

- [ ] **Step 1: 创建 `lib/schema.ts`**

```typescript
import { pgTable, serial, text, integer, timestamp } from 'drizzle-orm/pg-core'

export const chapters = pgTable('chapters', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  icon: text('icon').default('📄').notNull(),
  sort: integer('sort').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const steps = pgTable('steps', {
  id: serial('id').primaryKey(),
  chapterId: integer('chapter_id')
    .notNull()
    .references(() => chapters.id, { onDelete: 'cascade' }),
  sort: integer('sort').default(0).notNull(),
  content: text('content').notNull(),
  imageUrl: text('image_url'),
})

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
})

export type Chapter = typeof chapters.$inferSelect
export type Step = typeof steps.$inferSelect
export type Setting = typeof settings.$inferSelect
```

- [ ] **Step 2: 创建 `lib/db.ts`**

```typescript
import { drizzle } from 'drizzle-orm/vercel-postgres'
import { sql } from '@vercel/postgres'
import * as schema from './schema'

export const db = drizzle(sql, { schema })
```

- [ ] **Step 3: 创建 `drizzle.config.ts`**

```typescript
import type { Config } from 'drizzle-kit'

export default {
  schema: './lib/schema.ts',
  out: './drizzle',
  driver: 'pg',
  dbCredentials: {
    connectionString: process.env.POSTGRES_URL_NON_POOLING!,
  },
} satisfies Config
```

- [ ] **Step 4: 在 `package.json` 的 scripts 中添加 drizzle 命令**

在 `"scripts"` 里加：
```json
"db:push": "drizzle-kit push:pg",
"db:studio": "drizzle-kit studio"
```

- [ ] **Step 5: 提交**

```bash
git add -A
git commit -m "feat: add Drizzle schema and db config"
```

> **注意:** 本地开发阶段暂时跳过 `npm run db:push`，等 Task 13（Vercel 部署）时实际连接数据库后再执行。

---

### Task 3: Session 配置 + Auth Helpers + Middleware

**Files:**
- Create: `lib/session.ts`
- Create: `lib/auth.ts`
- Create: `middleware.ts`

- [ ] **Step 1: 创建 `lib/session.ts`**

```typescript
import { getIronSession, IronSession } from 'iron-session'
import { cookies } from 'next/headers'

export interface SessionData {
  pinAuth?: boolean
  adminAuth?: boolean
}

export const sessionOptions = {
  password: process.env.SESSION_SECRET!,
  cookieName: 'bulletin-session',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 8, // 8 小时
    httpOnly: true,
    sameSite: 'lax' as const,
  },
}

export async function getSession(): Promise<IronSession<SessionData>> {
  return getIronSession<SessionData>(cookies(), sessionOptions)
}
```

- [ ] **Step 2: 创建 `lib/auth.ts`**

```typescript
import { redirect } from 'next/navigation'
import { getSession } from './session'

export async function requirePin() {
  const session = await getSession()
  if (!session.pinAuth && !session.adminAuth) {
    redirect('/')
  }
  return session
}

export async function requireAdmin() {
  const session = await getSession()
  if (!session.adminAuth) {
    redirect('/admin/login')
  }
  return session
}
```

- [ ] **Step 3: 创建 `middleware.ts`（根目录）**

```typescript
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getIronSession } from 'iron-session'
import { SessionData, sessionOptions } from '@/lib/session'

export async function middleware(request: NextRequest) {
  const response = NextResponse.next()
  const session = await getIronSession<SessionData>(request, response, sessionOptions)
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/manual')) {
    if (!session.pinAuth && !session.adminAuth) {
      return NextResponse.redirect(new URL('/', request.url))
    }
  }

  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    if (!session.adminAuth) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
  }

  return response
}

export const config = {
  matcher: ['/manual/:path*', '/admin/:path*'],
}
```

- [ ] **Step 4: 提交**

```bash
git add -A
git commit -m "feat: add iron-session config, auth helpers, middleware"
```

---

### Task 4: Auth API Routes + DB Seed

**Files:**
- Create: `app/api/auth/pin/route.ts`
- Create: `app/api/auth/admin/route.ts`
- Create: `app/api/auth/logout/route.ts`
- Create: `app/api/seed/route.ts`（开发用，部署后删除）

- [ ] **Step 1: 创建 `app/api/auth/pin/route.ts`**

```typescript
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
```

- [ ] **Step 2: 创建 `app/api/auth/admin/route.ts`**

```typescript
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
```

- [ ] **Step 3: 创建 `app/api/auth/logout/route.ts`**

```typescript
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'

export async function POST() {
  const session = await getSession()
  session.destroy()
  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 4: 创建 `app/api/seed/route.ts`（仅开发环境用）**

```typescript
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { settings, chapters, steps } from '@/lib/schema'

export async function GET() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Only in development' }, { status: 403 })
  }

  // 初始化 settings
  await db.insert(settings).values([
    { key: 'pin', value: '1234' },
    { key: 'admin_password', value: 'admin' },
  ]).onConflictDoNothing()

  // 示例章节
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
```

- [ ] **Step 5: 提交**

```bash
git add -A
git commit -m "feat: add auth API routes and dev seed endpoint"
```

---

### Task 5: PIN 入口页 + PinPad 组件

**Files:**
- Create: `components/PinPad.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: 创建 `components/PinPad.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function PinPad() {
  const [digits, setDigits] = useState<string[]>([])
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleKey(key: string) {
    if (loading || digits.length >= 4) return
    const next = [...digits, key]
    setDigits(next)
    setError(false)

    if (next.length === 4) {
      setLoading(true)
      const res = await fetch('/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: next.join('') }),
      })
      if (res.ok) {
        router.push('/manual')
      } else {
        setError(true)
        setDigits([])
        setLoading(false)
      }
    }
  }

  function handleDelete() {
    setDigits(d => d.slice(0, -1))
    setError(false)
  }

  const keys = ['1','2','3','4','5','6','7','8','9','0']

  return (
    <div className="flex flex-col items-center gap-8">
      {/* 标题 */}
      <div className="text-center">
        <div className="text-4xl mb-3">⚙️</div>
        <h1 className="text-xl font-bold text-slate-100">IT 维护手册</h1>
        <p className="text-sm text-slate-500 mt-1">请输入 4 位访问密码</p>
      </div>

      {/* 圆点指示 */}
      <div className="flex gap-4">
        {[0,1,2,3].map(i => (
          <div
            key={i}
            className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
              error
                ? 'border-red-500 bg-red-500'
                : digits.length > i
                ? 'border-blue-500 bg-blue-500'
                : 'border-slate-600'
            }`}
          />
        ))}
      </div>

      {/* 键盘 */}
      <div className="grid grid-cols-3 gap-3 w-48">
        {keys.slice(0,9).map(k => (
          <button
            key={k}
            onClick={() => handleKey(k)}
            className="h-14 rounded-xl bg-slate-800 border border-slate-700 text-xl font-semibold text-slate-100 hover:bg-slate-700 active:scale-95 transition-all"
          >
            {k}
          </button>
        ))}
        <button
          onClick={handleDelete}
          className="h-14 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700 active:scale-95 transition-all"
        >
          ⌫
        </button>
        <button
          onClick={() => handleKey('0')}
          className="h-14 rounded-xl bg-slate-800 border border-slate-700 text-xl font-semibold text-slate-100 hover:bg-slate-700 active:scale-95 transition-all"
        >
          0
        </button>
        <div />
      </div>

      {error && (
        <p className="text-red-400 text-sm animate-pulse">密码错误，请重试</p>
      )}
    </div>
  )
}
```

- [ ] **Step 2: 替换 `app/page.tsx`**

```tsx
import PinPad from '@/components/PinPad'

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0d1117]">
      <PinPad />
    </main>
  )
}
```

- [ ] **Step 3: 启动 dev server 验证 PIN 页渲染**

```bash
npm run dev
```

访问 `http://localhost:3000`，应看到深色背景 + 键盘布局。无需测试登录功能（数据库尚未连接）。

- [ ] **Step 4: 提交**

```bash
git add -A
git commit -m "feat: add PIN entry page and PinPad component"
```

---

### Task 6: Chapters & Steps API

**Files:**
- Create: `app/api/chapters/route.ts`
- Create: `app/api/chapters/[id]/route.ts`
- Create: `app/api/chapters/[id]/steps/route.ts`
- Create: `app/api/steps/[id]/route.ts`

- [ ] **Step 1: 创建 `app/api/chapters/route.ts`**

```typescript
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
```

- [ ] **Step 2: 创建 `app/api/chapters/[id]/route.ts`**

```typescript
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
```

- [ ] **Step 3: 创建 `app/api/chapters/[id]/steps/route.ts`**

```typescript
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
```

- [ ] **Step 4: 创建 `app/api/steps/[id]/route.ts`**

```typescript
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
```

- [ ] **Step 5: 提交**

```bash
git add -A
git commit -m "feat: add chapters and steps API routes"
```

---

### Task 7: Settings API + Upload API

**Files:**
- Create: `app/api/settings/route.ts`
- Create: `app/api/upload/route.ts`

- [ ] **Step 1: 创建 `app/api/settings/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { settings } from '@/lib/schema'
import { eq } from 'drizzle-orm'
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
```

- [ ] **Step 2: 创建 `app/api/upload/route.ts`**

```typescript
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
```

- [ ] **Step 3: 提交**

```bash
git add -A
git commit -m "feat: add settings and upload API routes"
```

---

### Task 8: 手册阅读页

**Files:**
- Create: `components/ChapterNav.tsx`
- Create: `components/StepList.tsx`
- Create: `components/ImageViewer.tsx`
- Create: `app/manual/page.tsx`

- [ ] **Step 1: 创建 `components/ChapterNav.tsx`**

```tsx
'use client'

import { Chapter } from '@/lib/schema'
import { useRouter } from 'next/navigation'

interface Props {
  chapters: Chapter[]
  activeId: number
  onSelect: (id: number) => void
}

export default function ChapterNav({ chapters, activeId, onSelect }: Props) {
  const router = useRouter()

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/')
  }

  return (
    <aside className="w-40 flex-shrink-0 bg-[#111827] border-r border-[#21262d] flex flex-col h-screen sticky top-0">
      <div className="p-4 font-bold text-slate-100 text-sm flex items-center gap-2 border-b border-[#21262d]">
        <span>⚙️</span> IT 手册
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        <p className="text-[10px] text-slate-600 uppercase tracking-widest px-2 mb-2 mt-2">章节</p>
        {chapters.map(ch => (
          <button
            key={ch.id}
            onClick={() => onSelect(ch.id)}
            className={`w-full text-left px-3 py-2 rounded-md text-xs mb-1 transition-colors ${
              activeId === ch.id
                ? 'bg-blue-900/40 text-blue-400 border-l-2 border-blue-500'
                : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'
            }`}
          >
            {ch.icon} {ch.title}
          </button>
        ))}
      </nav>
      <div className="p-3 border-t border-[#21262d]">
        <button
          onClick={handleLogout}
          className="text-xs text-slate-600 hover:text-slate-400 transition-colors"
        >
          🔒 退出
        </button>
      </div>
    </aside>
  )
}
```

- [ ] **Step 2: 创建 `components/ImageViewer.tsx`**

```tsx
'use client'

import { useState } from 'react'
import Image from 'next/image'

interface Props {
  src: string
  alt?: string
}

export default function ImageViewer({ src, alt = '步骤截图' }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <div
        className="my-3 rounded-lg overflow-hidden border border-[#21262d] cursor-zoom-in"
        onClick={() => setOpen(true)}
      >
        <img src={src} alt={alt} className="w-full max-h-64 object-contain bg-[#161b22]" />
      </div>

      {open && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <img src={src} alt={alt} className="max-w-full max-h-full object-contain rounded-lg" />
        </div>
      )}
    </>
  )
}
```

- [ ] **Step 3: 创建 `components/StepList.tsx`**

```tsx
'use client'

import ReactMarkdown from 'react-markdown'
import ImageViewer from './ImageViewer'
import { Step } from '@/lib/schema'

interface Props {
  steps: Step[]
}

export default function StepList({ steps }: Props) {
  if (steps.length === 0) {
    return <p className="text-slate-600 text-sm italic">此章节暂无步骤</p>
  }

  return (
    <ol className="space-y-6">
      {steps.map((step, i) => (
        <li key={step.id} className="flex gap-4">
          <div className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-900/50 border border-blue-700 flex items-center justify-center text-blue-400 text-xs font-bold">
            {i + 1}
          </div>
          <div className="flex-1 pt-0.5">
            <div className="prose prose-invert prose-sm max-w-none text-slate-300">
              <ReactMarkdown>{step.content}</ReactMarkdown>
            </div>
            {step.imageUrl && <ImageViewer src={step.imageUrl} />}
          </div>
        </li>
      ))}
    </ol>
  )
}
```

- [ ] **Step 4: 创建 `app/manual/page.tsx`**

```tsx
'use client'

import { useState, useEffect, useCallback } from 'react'
import ChapterNav from '@/components/ChapterNav'
import StepList from '@/components/StepList'
import { Chapter, Step } from '@/lib/schema'

export default function ManualPage() {
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [activeId, setActiveId] = useState<number | null>(null)
  const [steps, setSteps] = useState<Step[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/chapters')
      .then(r => r.json())
      .then((data: Chapter[]) => {
        setChapters(data)
        if (data.length > 0) setActiveId(data[0].id)
        setLoading(false)
      })
  }, [])

  const loadSteps = useCallback((id: number) => {
    setLoading(true)
    fetch(`/api/chapters/${id}/steps`)
      .then(r => r.json())
      .then((data: Step[]) => {
        setSteps(data)
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    if (activeId !== null) loadSteps(activeId)
  }, [activeId, loadSteps])

  const activeChapter = chapters.find(c => c.id === activeId)
  const activeIndex = chapters.findIndex(c => c.id === activeId)

  function goToChapter(delta: number) {
    const next = chapters[activeIndex + delta]
    if (next) setActiveId(next.id)
  }

  return (
    <div className="flex min-h-screen bg-[#0d1117]">
      {activeId !== null && (
        <ChapterNav
          chapters={chapters}
          activeId={activeId}
          onSelect={setActiveId}
        />
      )}

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-8">
          {loading ? (
            <div className="text-slate-600 animate-pulse">加载中...</div>
          ) : activeChapter ? (
            <>
              {/* 进度条 */}
              <div className="mb-6">
                <div className="flex justify-between text-xs text-slate-600 mb-1">
                  <span className="text-slate-400 font-semibold text-lg">
                    {activeChapter.icon} {activeChapter.title}
                  </span>
                  <span>{activeIndex + 1} / {chapters.length}</span>
                </div>
                <div className="h-0.5 bg-[#21262d] rounded">
                  <div
                    className="h-0.5 bg-blue-500 rounded transition-all"
                    style={{ width: `${((activeIndex + 1) / chapters.length) * 100}%` }}
                  />
                </div>
              </div>

              <StepList steps={steps} />

              {/* 导航按钮 */}
              <div className="flex justify-between mt-10 pt-6 border-t border-[#21262d]">
                <button
                  onClick={() => goToChapter(-1)}
                  disabled={activeIndex === 0}
                  className="px-4 py-2 text-sm rounded-lg bg-[#1e293b] border border-[#334155] text-slate-400 disabled:opacity-30 hover:bg-[#2d3f55] transition-colors"
                >
                  ← 上一章
                </button>
                <button
                  onClick={() => goToChapter(1)}
                  disabled={activeIndex === chapters.length - 1}
                  className="px-4 py-2 text-sm rounded-lg bg-blue-900/40 border border-blue-700 text-blue-400 disabled:opacity-30 hover:bg-blue-900/60 transition-colors"
                >
                  下一章 →
                </button>
              </div>
            </>
          ) : (
            <p className="text-slate-600">暂无章节，请管理员添加内容。</p>
          )}
        </div>
      </main>
    </div>
  )
}
```

- [ ] **Step 5: 提交**

```bash
git add -A
git commit -m "feat: add manual reader page with chapter nav and step list"
```

---

### Task 9: 管理员登录页

**Files:**
- Create: `app/admin/login/page.tsx`

- [ ] **Step 1: 创建 `app/admin/login/page.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminLoginPage() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const res = await fetch('/api/auth/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })

    if (res.ok) {
      router.push('/admin')
    } else {
      setError('密码错误')
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0d1117]">
      <div className="w-80">
        <div className="text-center mb-8">
          <div className="text-3xl mb-2">🔐</div>
          <h1 className="text-lg font-bold text-slate-100">管理员登录</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="管理员密码"
            className="w-full px-4 py-3 rounded-lg bg-[#111827] border border-[#21262d] text-slate-100 placeholder-slate-600 focus:outline-none focus:border-blue-500 transition-colors"
            autoFocus
          />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading || !password}
            className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold disabled:opacity-40 transition-colors"
          >
            {loading ? '登录中...' : '登录'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <a href="/" className="text-xs text-slate-600 hover:text-slate-400">← 返回手册入口</a>
        </div>
      </div>
    </main>
  )
}
```

- [ ] **Step 2: 提交**

```bash
git add -A
git commit -m "feat: add admin login page"
```

---

### Task 10: 管理后台 - 章节编辑器

**Files:**
- Create: `components/admin/StepEditor.tsx`
- Create: `components/admin/ChapterEditor.tsx`
- Create: `components/admin/ChapterManager.tsx`

- [ ] **Step 1: 创建 `components/admin/StepEditor.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { Step } from '@/lib/schema'

interface Props {
  chapterId: number
  steps: Step[]
  images: { url: string; pathname: string }[]
  onRefresh: () => void
}

export default function StepEditor({ chapterId, steps, images, onRefresh }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [adding, setAdding] = useState(false)
  const [newContent, setNewContent] = useState('')
  const [newImageUrl, setNewImageUrl] = useState('')

  async function handleUpdate(id: number) {
    await fetch(`/api/steps/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, imageUrl: imageUrl || null }),
    })
    setEditingId(null)
    onRefresh()
  }

  async function handleDelete(id: number) {
    if (!confirm('删除此步骤？')) return
    await fetch(`/api/steps/${id}`, { method: 'DELETE' })
    onRefresh()
  }

  async function handleAdd() {
    if (!newContent.trim()) return
    await fetch(`/api/chapters/${chapterId}/steps`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newContent, imageUrl: newImageUrl || null, sort: steps.length }),
    })
    setNewContent('')
    setNewImageUrl('')
    setAdding(false)
    onRefresh()
  }

  return (
    <div className="space-y-3">
      {steps.map((step, i) => (
        <div key={step.id} className="bg-[#161b22] border border-[#21262d] rounded-lg p-3">
          {editingId === step.id ? (
            <div className="space-y-2">
              <textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 bg-[#0d1117] border border-[#334155] rounded text-sm text-slate-200 focus:outline-none focus:border-blue-500"
              />
              <select
                value={imageUrl}
                onChange={e => setImageUrl(e.target.value)}
                className="w-full px-3 py-2 bg-[#0d1117] border border-[#334155] rounded text-sm text-slate-400 focus:outline-none"
              >
                <option value="">无图片</option>
                {images.map(img => (
                  <option key={img.url} value={img.url}>{img.pathname}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <button onClick={() => handleUpdate(step.id)} className="px-3 py-1 text-xs bg-blue-700 hover:bg-blue-600 rounded text-white">保存</button>
                <button onClick={() => setEditingId(null)} className="px-3 py-1 text-xs bg-slate-700 hover:bg-slate-600 rounded text-slate-300">取消</button>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-blue-900/50 border border-blue-700 flex items-center justify-center text-blue-400 text-[10px] font-bold flex-shrink-0">
                {i + 1}
              </span>
              <div className="flex-1 text-sm text-slate-300 break-words">{step.content}</div>
              <div className="flex gap-1 flex-shrink-0">
                <button
                  onClick={() => { setEditingId(step.id); setContent(step.content); setImageUrl(step.imageUrl ?? '') }}
                  className="px-2 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 rounded text-slate-400"
                >编辑</button>
                <button
                  onClick={() => handleDelete(step.id)}
                  className="px-2 py-1 text-[11px] bg-red-950 hover:bg-red-900 rounded text-red-400"
                >删</button>
              </div>
            </div>
          )}
        </div>
      ))}

      {adding ? (
        <div className="bg-[#161b22] border border-blue-800 rounded-lg p-3 space-y-2">
          <textarea
            value={newContent}
            onChange={e => setNewContent(e.target.value)}
            rows={3}
            placeholder="步骤内容（支持 Markdown）"
            className="w-full px-3 py-2 bg-[#0d1117] border border-[#334155] rounded text-sm text-slate-200 focus:outline-none focus:border-blue-500"
            autoFocus
          />
          <select
            value={newImageUrl}
            onChange={e => setNewImageUrl(e.target.value)}
            className="w-full px-3 py-2 bg-[#0d1117] border border-[#334155] rounded text-sm text-slate-400 focus:outline-none"
          >
            <option value="">无图片</option>
            {images.map(img => (
              <option key={img.url} value={img.url}>{img.pathname}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <button onClick={handleAdd} className="px-3 py-1 text-xs bg-blue-700 hover:bg-blue-600 rounded text-white">添加</button>
            <button onClick={() => setAdding(false)} className="px-3 py-1 text-xs bg-slate-700 rounded text-slate-300">取消</button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="w-full py-2 text-xs text-slate-500 hover:text-blue-400 border border-dashed border-[#334155] hover:border-blue-700 rounded-lg transition-colors"
        >
          + 添加步骤
        </button>
      )}
    </div>
  )
}
```

- [ ] **Step 2: 创建 `components/admin/ChapterEditor.tsx`**

```tsx
'use client'

import { useState, useEffect } from 'react'
import { Chapter, Step } from '@/lib/schema'
import StepEditor from './StepEditor'

interface Props {
  chapter: Chapter
  images: { url: string; pathname: string }[]
  onClose: () => void
  onSaved: () => void
}

export default function ChapterEditor({ chapter, images, onClose, onSaved }: Props) {
  const [title, setTitle] = useState(chapter.title)
  const [icon, setIcon] = useState(chapter.icon)
  const [steps, setSteps] = useState<Step[]>([])

  async function loadSteps() {
    const res = await fetch(`/api/chapters/${chapter.id}/steps`)
    setSteps(await res.json())
  }

  useEffect(() => { loadSteps() }, [chapter.id])

  async function handleSave() {
    await fetch(`/api/chapters/${chapter.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, icon }),
    })
    onSaved()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex justify-end">
      <div className="w-full max-w-xl bg-[#111827] h-full flex flex-col border-l border-[#21262d] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#21262d]">
          <h2 className="text-sm font-bold text-slate-100">编辑章节</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 text-lg">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="flex gap-2">
            <input
              value={icon}
              onChange={e => setIcon(e.target.value)}
              className="w-14 px-2 py-2 bg-[#0d1117] border border-[#21262d] rounded text-center text-lg focus:outline-none focus:border-blue-500"
              maxLength={2}
            />
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="flex-1 px-3 py-2 bg-[#0d1117] border border-[#21262d] rounded text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              placeholder="章节标题"
            />
            <button
              onClick={handleSave}
              className="px-4 py-2 text-xs bg-blue-700 hover:bg-blue-600 rounded text-white"
            >
              保存
            </button>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-3">步骤列表</p>
            <StepEditor
              chapterId={chapter.id}
              steps={steps}
              images={images}
              onRefresh={loadSteps}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: 创建 `components/admin/ChapterManager.tsx`**

```tsx
'use client'

import { useState, useEffect } from 'react'
import { Chapter } from '@/lib/schema'
import ChapterEditor from './ChapterEditor'

interface Props {
  images: { url: string; pathname: string }[]
}

export default function ChapterManager({ images }: Props) {
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [editing, setEditing] = useState<Chapter | null>(null)
  const [newTitle, setNewTitle] = useState('')
  const [newIcon, setNewIcon] = useState('📄')
  const [adding, setAdding] = useState(false)

  async function loadChapters() {
    const res = await fetch('/api/chapters')
    setChapters(await res.json())
  }

  useEffect(() => { loadChapters() }, [])

  async function handleAdd() {
    if (!newTitle.trim()) return
    await fetch('/api/chapters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newTitle, icon: newIcon, sort: chapters.length }),
    })
    setNewTitle('')
    setNewIcon('📄')
    setAdding(false)
    loadChapters()
  }

  async function handleDelete(id: number) {
    if (!confirm('删除此章节及其所有步骤？')) return
    await fetch(`/api/chapters/${id}`, { method: 'DELETE' })
    loadChapters()
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-sm font-semibold text-slate-300">章节列表</h2>
        <button
          onClick={() => setAdding(true)}
          className="px-3 py-1.5 text-xs bg-blue-700 hover:bg-blue-600 rounded text-white"
        >
          + 新增章节
        </button>
      </div>

      {adding && (
        <div className="bg-[#161b22] border border-blue-800 rounded-lg p-3 mb-3 flex gap-2">
          <input
            value={newIcon}
            onChange={e => setNewIcon(e.target.value)}
            className="w-12 px-2 py-2 bg-[#0d1117] border border-[#21262d] rounded text-center text-lg focus:outline-none"
            maxLength={2}
          />
          <input
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            placeholder="章节标题"
            className="flex-1 px-3 py-2 bg-[#0d1117] border border-[#21262d] rounded text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            autoFocus
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
          />
          <button onClick={handleAdd} className="px-3 py-1 text-xs bg-blue-700 hover:bg-blue-600 rounded text-white">添加</button>
          <button onClick={() => setAdding(false)} className="px-3 py-1 text-xs bg-slate-700 rounded text-slate-300">取消</button>
        </div>
      )}

      <div className="space-y-2">
        {chapters.map(ch => (
          <div key={ch.id} className="bg-[#161b22] border border-[#21262d] rounded-lg px-4 py-3 flex items-center gap-3">
            <span className="text-lg">{ch.icon}</span>
            <div className="flex-1">
              <p className="text-sm text-slate-200 font-medium">{ch.title}</p>
            </div>
            <button
              onClick={() => setEditing(ch)}
              className="px-3 py-1 text-xs bg-slate-800 hover:bg-slate-700 rounded text-slate-400"
            >
              编辑
            </button>
            <button
              onClick={() => handleDelete(ch.id)}
              className="px-3 py-1 text-xs bg-red-950 hover:bg-red-900 rounded text-red-400"
            >
              删除
            </button>
          </div>
        ))}
        {chapters.length === 0 && (
          <p className="text-slate-600 text-sm text-center py-8">暂无章节，点击「新增章节」开始</p>
        )}
      </div>

      {editing && (
        <ChapterEditor
          chapter={editing}
          images={images}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); loadChapters() }}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 4: 提交**

```bash
git add -A
git commit -m "feat: add admin chapter manager and step editor components"
```

---

### Task 11: 管理后台 - 图片库 + 密码设置 + 页面组装

**Files:**
- Create: `components/admin/ImageLibrary.tsx`
- Create: `components/admin/PasswordSettings.tsx`
- Create: `app/admin/page.tsx`

- [ ] **Step 1: 创建 `components/admin/ImageLibrary.tsx`**

```tsx
'use client'

import { useState, useEffect, useRef } from 'react'

interface BlobItem {
  url: string
  pathname: string
  size: number
}

interface Props {
  onImagesChange: (images: BlobItem[]) => void
}

export default function ImageLibrary({ onImagesChange }: Props) {
  const [images, setImages] = useState<BlobItem[]>([])
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function loadImages() {
    const res = await fetch('/api/upload')
    const data = await res.json()
    setImages(data)
    onImagesChange(data)
  }

  useEffect(() => { loadImages() }, [])

  async function handleUpload(file: File) {
    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    await fetch('/api/upload', { method: 'POST', body: formData })
    await loadImages()
    setUploading(false)
  }

  async function handleDelete(url: string) {
    if (!confirm('删除此图片？')) return
    await fetch('/api/upload', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
    loadImages()
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleUpload(file)
  }

  return (
    <div>
      <div
        onDrop={handleDrop}
        onDragOver={e => e.preventDefault()}
        onClick={() => inputRef.current?.click()}
        className="border-2 border-dashed border-[#334155] hover:border-blue-600 rounded-lg p-8 text-center cursor-pointer transition-colors mb-5"
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0])}
        />
        {uploading ? (
          <p className="text-blue-400 text-sm animate-pulse">上传中...</p>
        ) : (
          <p className="text-slate-500 text-sm">拖拽图片到此处，或点击上传</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {images.map(img => (
          <div key={img.url} className="relative group">
            <img
              src={img.url}
              alt={img.pathname}
              className="w-full h-24 object-cover rounded-lg border border-[#21262d] bg-[#161b22]"
            />
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
              <button
                onClick={() => handleDelete(img.url)}
                className="px-2 py-1 text-xs bg-red-800 hover:bg-red-700 rounded text-white"
              >
                删除
              </button>
            </div>
            <p className="text-[10px] text-slate-600 mt-1 truncate">{img.pathname}</p>
          </div>
        ))}
        {images.length === 0 && !uploading && (
          <p className="col-span-3 text-slate-600 text-sm text-center py-4">暂无图片</p>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: 创建 `components/admin/PasswordSettings.tsx`**

```tsx
'use client'

import { useState, useEffect } from 'react'

export default function PasswordSettings() {
  const [pin, setPin] = useState('')
  const [adminPwd, setAdminPwd] = useState('')
  const [msg, setMsg] = useState('')

  async function handleSave() {
    if (pin && (pin.length !== 4 || !/^\d{4}$/.test(pin))) {
      setMsg('PIN 必须是 4 位数字')
      return
    }

    const body: Record<string, string> = {}
    if (pin) body.pin = pin
    if (adminPwd) body.admin_password = adminPwd

    if (Object.keys(body).length === 0) { setMsg('无变更'); return }

    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    setMsg('已保存')
    setPin('')
    setAdminPwd('')
    setTimeout(() => setMsg(''), 3000)
  }

  return (
    <div className="max-w-sm space-y-4">
      <div>
        <label className="text-xs text-slate-500 block mb-1">访客 PIN（4 位数字）</label>
        <input
          value={pin}
          onChange={e => setPin(e.target.value)}
          placeholder="留空不修改"
          maxLength={4}
          className="w-full px-3 py-2 bg-[#0d1117] border border-[#21262d] rounded text-sm text-slate-100 focus:outline-none focus:border-blue-500"
        />
      </div>
      <div>
        <label className="text-xs text-slate-500 block mb-1">管理员密码</label>
        <input
          type="password"
          value={adminPwd}
          onChange={e => setAdminPwd(e.target.value)}
          placeholder="留空不修改"
          className="w-full px-3 py-2 bg-[#0d1117] border border-[#21262d] rounded text-sm text-slate-100 focus:outline-none focus:border-blue-500"
        />
      </div>
      <button
        onClick={handleSave}
        className="px-4 py-2 text-sm bg-blue-700 hover:bg-blue-600 rounded text-white"
      >
        保存
      </button>
      {msg && <p className="text-green-400 text-sm">{msg}</p>}
    </div>
  )
}
```

- [ ] **Step 3: 创建 `app/admin/page.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import ChapterManager from '@/components/admin/ChapterManager'
import ImageLibrary from '@/components/admin/ImageLibrary'
import PasswordSettings from '@/components/admin/PasswordSettings'

type Tab = 'chapters' | 'images' | 'settings'

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('chapters')
  const [images, setImages] = useState<{ url: string; pathname: string }[]>([])
  const router = useRouter()

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/admin/login')
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'chapters', label: '📖 章节管理' },
    { key: 'images', label: '🖼 图片库' },
    { key: 'settings', label: '🔑 密码设置' },
  ]

  return (
    <div className="flex min-h-screen bg-[#0f0f1a]">
      {/* 侧边栏 */}
      <aside className="w-44 bg-[#0d1117] border-r border-[#21262d] flex flex-col">
        <div className="p-4 text-sm font-bold text-orange-400 border-b border-[#21262d]">
          ⚙️ 管理后台
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`w-full text-left px-3 py-2 rounded-md text-xs transition-colors ${
                tab === t.key
                  ? 'bg-orange-950/50 text-orange-400'
                  : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-[#21262d] space-y-2">
          <a href="/manual" className="block text-xs text-slate-600 hover:text-slate-400">
            → 查看手册
          </a>
          <button onClick={handleLogout} className="text-xs text-slate-600 hover:text-slate-400">
            🔒 退出
          </button>
        </div>
      </aside>

      {/* 主内容区 */}
      <main className="flex-1 p-6">
        <div className="max-w-3xl mx-auto">
          {tab === 'chapters' && <ChapterManager images={images} />}
          {tab === 'images' && <ImageLibrary onImagesChange={setImages} />}
          {tab === 'settings' && <PasswordSettings />}
        </div>
      </main>
    </div>
  )
}
```

- [ ] **Step 4: 提交**

```bash
git add -A
git commit -m "feat: complete admin panel with image library and password settings"
```

---

### Task 12: Vercel 部署

**Files:**
- Modify: `next.config.ts`（如需）
- 操作：Vercel Dashboard + GitHub

- [ ] **Step 1: 推送到 GitHub**

在 GitHub 上创建新仓库（如 `it-manual`），然后：

```bash
git remote add origin https://github.com/<你的用户名>/it-manual.git
git branch -M main
git push -u origin main
```

- [ ] **Step 2: 在 Vercel 导入项目**

1. 打开 vercel.com → New Project → Import Git Repository
2. 选择刚才推送的 `it-manual` 仓库
3. Framework Preset 自动识别为 **Next.js**，保持默认

- [ ] **Step 3: 开启 Vercel Postgres**

1. Vercel Dashboard → Storage → Create → **Postgres**
2. 选择离你最近的区域，创建后点击 **Connect to Project**
3. 选择刚才的项目，Vercel 自动注入 `POSTGRES_URL`、`POSTGRES_URL_NON_POOLING` 等环境变量

- [ ] **Step 4: 开启 Vercel Blob**

1. Vercel Dashboard → Storage → Create → **Blob**
2. Connect to Project，Vercel 自动注入 `BLOB_READ_WRITE_TOKEN`

- [ ] **Step 5: 添加 SESSION_SECRET 环境变量**

1. Vercel Dashboard → 你的项目 → Settings → Environment Variables
2. 添加：
   - Name: `SESSION_SECRET`
   - Value: 随机 32 位字符串（可用 `openssl rand -base64 32` 生成）
   - Environment: Production + Preview + Development

- [ ] **Step 6: 将 Vercel 环境变量同步到本地**

```bash
npx vercel link          # 关联本地目录到 Vercel 项目
npx vercel env pull .env.local   # 拉取所有环境变量到 .env.local
```

- [ ] **Step 7: 初始化数据库（推送 schema）**

```bash
npm run db:push
```

Expected: Drizzle 连接 Neon 数据库，创建 `chapters`、`steps`、`settings` 三张表，无报错。

- [ ] **Step 8: 初始化种子数据**

项目部署后访问：`https://你的域名/api/seed`

Expected: 返回 `{"ok":true,"message":"Seed complete"}`，数据库里写入初始 PIN=1234、admin_password=admin 和示例章节。

- [ ] **Step 9: 删除 seed 路由（仅开发用）**

```bash
rm app/api/seed/route.ts
git add -A
git commit -m "chore: remove dev seed endpoint"
git push
```

- [ ] **Step 10: 验证生产环境**

1. 打开 Vercel 分配的域名（如 `it-manual.vercel.app`）
2. 输入 PIN `1234` → 应跳转到 `/manual`
3. 访问 `/admin/login` → 输入 `admin` → 应进入后台
4. 在后台新增章节和步骤，回到阅读页确认显示

---

## 完成标志

- [ ] PIN 页面可以输入密码并跳转手册
- [ ] 手册页左侧章节导航，右侧步骤+图片正常显示
- [ ] 管理后台可以增删改章节和步骤
- [ ] 图片上传后可在步骤编辑器中选择
- [ ] 密码修改后立即生效
- [ ] 部署在 Vercel，URL 可访问
