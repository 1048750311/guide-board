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

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="text-center">
        <div className="text-4xl mb-3">⚙️</div>
        <h1 className="text-xl font-bold text-slate-100">IT 维护手册</h1>
        <p className="text-sm text-slate-500 mt-1">请输入 4 位访问密码</p>
      </div>

      <div className="flex gap-4">
        {[0, 1, 2, 3].map(i => (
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

      <div className="grid grid-cols-3 gap-3 w-48">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(k => (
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
