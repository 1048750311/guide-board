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
