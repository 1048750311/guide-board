# IT 维护手册公告板 · 设计文档

## 概述

一个供 IT 维护团队内部使用的步骤手册网站。访客输入 4 位 PIN 后进入只读阅读页；管理员通过独立后台管理章节内容和图片。

---

## 技术栈

- **后端**: Node.js + Express + better-sqlite3
- **前端**: Vue 3 + Vite（阅读页 + 管理后台共用一套构建）
- **存储**: SQLite（章节/步骤内容） + 本地 `uploads/` 文件夹（图片）
- **认证**: PIN 用 session cookie；Admin 用独立密码 + session

---

## 路由结构

| 路由 | 说明 |
|------|------|
| `GET /` | PIN 输入页（未登录时所有路由重定向到此） |
| `POST /api/auth/pin` | 验证 4 位 PIN，成功写入 session |
| `GET /manual` | 手册阅读页（需 PIN session） |
| `GET /admin` | 管理后台（需 Admin session） |
| `POST /api/auth/admin` | 管理员登录 |
| `POST /api/auth/logout` | 退出登录 |
| `/api/chapters/*` | 章节 CRUD（Admin 权限） |
| `/api/settings/*` | PIN/Admin 密码修改（Admin 权限） |
| `/api/upload` | 图片上传（Admin 权限） |
| `/uploads/:file` | 静态图片访问（需 PIN session） |

---

## 数据库 Schema

```sql
-- 章节
CREATE TABLE chapters (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  title     TEXT    NOT NULL,
  icon      TEXT    DEFAULT '📄',
  sort      INTEGER DEFAULT 0,
  created_at TEXT   DEFAULT (datetime('now'))
);

-- 步骤（属于某章节）
CREATE TABLE steps (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  chapter_id INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  sort       INTEGER DEFAULT 0,
  content    TEXT    NOT NULL,   -- Markdown 文本
  image_url  TEXT                -- /uploads/xxx.png 或 null
);

-- 系统配置（PIN、Admin 密码等）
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
- 输入满 4 位自动提交，错误时震动动画+清空
- 通过后跳转 `/manual`

### 2. 手册阅读页（`/manual`）
- 深色主题（背景 `#0d1117`）
- **左侧边栏**（160px）：章节列表，当前章节高亮蓝色，底部退出按钮
- **右侧内容区**：
  - 章节标题 + 最后更新时间
  - 进度条（当前章节 / 总章节数）
  - 步骤列表：编号圆圈 + Markdown 文本 + 可选截图
  - 上一章 / 下一章导航按钮
- 图片点击可放大查看

### 3. 管理后台（`/admin`）
- **左侧菜单**：章节管理 / 密码设置 / 图片上传
- **章节管理**：
  - 列表显示所有章节（可拖拽排序）
  - 新增 / 编辑章节：标题、图标 emoji、步骤列表
  - 每个步骤：Markdown 文本编辑框 + 图片选择（从已上传图片中选或新上传）
  - 删除章节（二次确认）
- **密码设置**：修改访客 PIN（4 位数字）和 Admin 密码
- **图片上传**：拖拽或点击上传，显示已上传图片列表，支持删除

---

## 认证机制

- 使用 `express-session` + 内存 store（单机部署，无需 Redis）
- PIN session key: `req.session.pinAuth = true`
- Admin session key: `req.session.adminAuth = true`
- Admin 同时拥有 PIN 权限
- Session 过期时间：8 小时
- PIN 和 Admin 密码均存于 SQLite `settings` 表，明文存储（内网工具，非公网）

---

## 文件结构

```
bulletin-board/
├── server/
│   ├── index.js          # Express 入口
│   ├── db.js             # SQLite 初始化 + 查询函数
│   ├── middleware/
│   │   └── auth.js       # requirePin / requireAdmin 中间件
│   └── routes/
│       ├── auth.js       # /api/auth/*
│       ├── chapters.js   # /api/chapters/*
│       ├── settings.js   # /api/settings/*
│       └── upload.js     # /api/upload
├── web/
│   ├── src/
│   │   ├── main.js
│   │   ├── App.vue
│   │   ├── router.js     # Vue Router（/, /manual, /admin）
│   │   ├── api/          # axios 封装
│   │   └── components/
│   │       ├── PinPad.vue
│   │       ├── ManualReader.vue
│   │       ├── ChapterNav.vue
│   │       ├── StepList.vue
│   │       └── admin/
│   │           ├── ChapterManager.vue
│   │           ├── ChapterEditor.vue
│   │           ├── PasswordSettings.vue
│   │           └── ImageUploader.vue
│   └── vite.config.js
├── uploads/              # 上传的图片
├── data/
│   └── manual.db         # SQLite 数据库
└── package.json
```

---

## 范围限制（不在本次实现内）

- 多语言支持
- 用户账号系统（不需要，共享 PIN 即可）
- 版本历史 / 回滚
- 全文搜索（可后续加）
- 移动端专属优化（响应式基本可用即可）
