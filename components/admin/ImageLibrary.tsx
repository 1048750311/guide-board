'use client'

import { useState, useEffect, useRef } from 'react'

interface BlobItem {
  url: string
  pathname: string
  size: number
}

interface Props {
  onImagesChange: (images: BlobItem[]) => void
}

export default function ImageLibrary({ onImagesChange }: Props) {
  const [images, setImages] = useState<BlobItem[]>([])
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function loadImages() {
    const res = await fetch('/api/upload')
    const data = await res.json()
    setImages(data)
    onImagesChange(data)
  }

  useEffect(() => { loadImages() }, [])

  async function handleUpload(file: File) {
    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    await fetch('/api/upload', { method: 'POST', body: formData })
    await loadImages()
    setUploading(false)
  }

  async function handleDelete(url: string) {
    if (!confirm('删除此图片？')) return
    await fetch('/api/upload', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
    loadImages()
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleUpload(file)
  }

  return (
    <div>
      <div
        onDrop={handleDrop}
        onDragOver={e => e.preventDefault()}
        onClick={() => inputRef.current?.click()}
        className="border-2 border-dashed border-[#334155] hover:border-blue-600 rounded-lg p-8 text-center cursor-pointer transition-colors mb-5"
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0])}
        />
        {uploading ? (
          <p className="text-blue-400 text-sm animate-pulse">上传中...</p>
        ) : (
          <p className="text-slate-500 text-sm">拖拽图片到此处，或点击上传</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {images.map(img => (
          <div key={img.url} className="relative group">
            <img
              src={img.url}
              alt={img.pathname}
              className="w-full h-24 object-cover rounded-lg border border-[#21262d] bg-[#161b22]"
            />
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
              <button
                onClick={() => handleDelete(img.url)}
                className="px-2 py-1 text-xs bg-red-800 hover:bg-red-700 rounded text-white"
              >
                删除
              </button>
            </div>
            <p className="text-[10px] text-slate-600 mt-1 truncate">{img.pathname}</p>
          </div>
        ))}
        {images.length === 0 && !uploading && (
          <p className="col-span-3 text-slate-600 text-sm text-center py-4">暂无图片</p>
        )}
      </div>
    </div>
  )
}
