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
