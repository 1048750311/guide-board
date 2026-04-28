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
