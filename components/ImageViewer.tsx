'use client'

import { useState } from 'react'

interface Props {
  src: string
  alt?: string
}

export default function ImageViewer({ src, alt = '步骤截图' }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <div
        className="my-3 rounded-lg overflow-hidden border border-[#21262d] cursor-zoom-in"
        onClick={() => setOpen(true)}
      >
        <img src={src} alt={alt} className="w-full max-h-64 object-contain bg-[#161b22]" />
      </div>

      {open && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <img src={src} alt={alt} className="max-w-full max-h-full object-contain rounded-lg" />
        </div>
      )}
    </>
  )
}
