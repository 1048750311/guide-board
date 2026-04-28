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
