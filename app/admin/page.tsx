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
