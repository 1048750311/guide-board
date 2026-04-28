'use client'

import { useState } from 'react'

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
