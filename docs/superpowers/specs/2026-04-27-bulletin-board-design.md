# IT 维护手册公告板 · 设计文档

## 概述

供 IT 维护团队内部使用的步骤手册网站，部署在 Vercel。访客输入 4 位 PIN 后进入只读阅读页；管理员通过独立后台管理章节内容和图片。

---

## 技术栈

| 层 | 选型 | 说明 |
|----|------|------|
| 框架 | Next.js 14 (App Router) | 前后端一体，Vercel 原生支持 |
| 数据库 | Vercel Postgres (Neon) | 免费套餐 256MB，serverless 友好 |
| 图片存储 | Vercel Blob | 免费套餐 1GB，上传/读取简单 |
| 认证 | iron-session | 轻量 cookie session，无需数据库 |
| 样式 | Tailwind CSS | 工具类，深色主题容易实现 |
| ORM | Drizzle ORM | 轻量，与 Vercel Postgres 配合好 |

---

## 路由结构

### 页面路由（Next.js App Router）

| 路由 | 说明 |
|------|------|
| `/` | PIN 输入页 |
| `/manual` | 手册阅读页（需 PIN） |
| `/admin` | 管理后台（需 Admin） |
| `/admin/login` | 管理员登录页 |

### API 路由（Route Handlers）

| 路由 | 方法 | 说明 |
|------|------|------|
| `/api/auth/pin` | POST | 验证 4 位 PIN |
| `/api/auth/admin` | POST | 管理员登录 |
| `/api/auth/logout` | POST | 退出登录 |
| `/api/chapters` | GET / POST | 获取章节列表 / 新增章节 |
| `/api/chapters/[id]` | PUT / DELETE | 编辑 / 删除章节 |
| `/api/chapters/[id]/steps` | GET / POST | 获取步骤 / 新增步骤 |
| `/api/steps/[id]` | PUT / DELETE | 编辑 / 删除步骤 |
| `/api/upload` | POST | 上传图片到 Vercel Blob |
| `/api/settings` | GET / PUT | 读取 / 修改 PIN 和 Admin 密码 |

---

## 数据库 Schema（PostgreSQL）

```sql
-- 章节
CREATE TABLE chapters (
  id         SERIAL PRIMARY KEY,
  title      TEXT    NOT NULL,
  icon       TEXT    DEFAULT '📄',
  sort       INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT now()
);

-- 步骤（属于某章节）
CREATE TABLE steps (
  id         SERIAL PRIMARY KEY,
  chapter_id INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  sort       INTEGER DEFAULT 0,
  content    TEXT    NOT NULL,   -- Markdown 文本
  image_url  TEXT                -- Vercel Blob URL 或 null
);

-- 系统配置（PIN、Admin 密码）
CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
-- 初始数据: pin='1234', admin_password='admin'
```

---

## 页面设计

### 1. PIN 入口页（`/`）
- 深色背景，居中数字键盘（1–9 + 0）
- 4 个圆点显示输入进度
- 输入满 4 位自动提交，错误时震动动画 + 清空
- 通过后设置 session cookie，跳转 `/manual`

### 2. 手册阅读页（`/manual`）
- 深色主题（背景 `#0d1117`）
- **左侧边栏**（160px）：章节列表，当前章节高亮蓝色，底部退出按钮
- **右侧内容区**：
  - 章节标题 + 最后更新时间
  - 进度条（当前章节 / 总章节数）
  - 步骤列表：编号圆圈 + Markdown 渲染 + 可选截图
  - 上一章 / 下一章导航按钮
  - 图片点击放大查看
- 无 PIN session 时服务端重定向到 `/`

### 3. 管理员登录页（`/admin/login`）
- 简单的密码输入框 + 登录按钮
- 错误提示

### 4. 管理后台（`/admin`）
- **左侧菜单**：章节管理 / 密码设置 / 图片库
- **章节管理**：
  - 章节列表（可拖拽排序）
  - 新增 / 编辑章节：标题、图标 emoji
  - 步骤编辑器：Markdown 文本框 + 从图片库选图
  - 删除章节（二次确认）
- **密码设置**：修改访客 PIN（4 位数字）和 Admin 密码
- **图片库**：拖拽上传，显示已上传图片，支持删除（从 Vercel Blob 删除）

---

## 认证机制

- 使用 `iron-session` 加密 cookie（无需数据库存 session）
- Cookie key: `bulletin-session`
- Session 字段：`{ pinAuth: boolean, adminAuth: boolean }`
- Admin 自动拥有 PIN 权限
- Session 过期：8 小时
- PIN 和 Admin 密码存于 PostgreSQL `settings` 表，明文（内网工具）
- 中间件（`middleware.ts`）保护 `/manual` 和 `/admin` 路由

---

## 文件结构

```
bulletin-board/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                  # PIN 入口页
│   ├── manual/
│   │   └── page.tsx              # 手册阅读页
│   ├── admin/
│   │   ├── login/page.tsx        # 管理员登录
│   │   └── page.tsx              # 管理后台
│   └── api/
│       ├── auth/
│       │   ├── pin/route.ts
│       │   ├── admin/route.ts
│       │   └── logout/route.ts
│       ├── chapters/
│       │   ├── route.ts
│       │   └── [id]/
│       │       ├── route.ts
│       │       └── steps/route.ts
│       ├── steps/[id]/route.ts
│       ├── upload/route.ts
│       └── settings/route.ts
├── components/
│   ├── PinPad.tsx
│   ├── ChapterNav.tsx
│   ├── StepList.tsx
│   ├── ImageViewer.tsx           # 点击放大
│   └── admin/
│       ├── ChapterManager.tsx
│       ├── ChapterEditor.tsx
│       ├── StepEditor.tsx
│       ├── ImageLibrary.tsx
│       └── PasswordSettings.tsx
├── lib/
│   ├── db.ts                     # Drizzle + Vercel Postgres
│   ├── schema.ts                 # Drizzle schema
│   ├── session.ts                # iron-session 配置
│   └── auth.ts                   # requirePin / requireAdmin helpers
├── middleware.ts                 # 路由保护
├── tailwind.config.ts
└── package.json
```

---

## Vercel 部署配置

- 连接 GitHub 仓库，Vercel 自动检测 Next.js
- 在 Vercel Dashboard 开启 Postgres 和 Blob，自动注入环境变量
- 需手动设置的环境变量：
  - `SESSION_SECRET`（32 位随机字符串，用于 iron-session 加密）

---

## 范围限制（不在本次实现内）

- 全文搜索
- 版本历史 / 回滚
- 移动端专属优化（响应式基本可用即可）
- 多语言支持
