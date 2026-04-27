import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'IT 维护手册',
  description: 'IT 团队内部维护手册',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh">
      <body className="min-h-screen bg-[#0d1117] text-slate-200 antialiased">
        {children}
      </body>
    </html>
  )
}
