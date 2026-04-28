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
