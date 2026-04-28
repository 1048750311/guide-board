'use client'

import ReactMarkdown from 'react-markdown'
import ImageViewer from './ImageViewer'
import { Step } from '@/lib/schema'

interface Props {
  steps: Step[]
}

export default function StepList({ steps }: Props) {
  if (steps.length === 0) {
    return <p className="text-slate-600 text-sm italic">此章节暂无步骤</p>
  }

  return (
    <ol className="space-y-6">
      {steps.map((step, i) => (
        <li key={step.id} className="flex gap-4">
          <div className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-900/50 border border-blue-700 flex items-center justify-center text-blue-400 text-xs font-bold">
            {i + 1}
          </div>
          <div className="flex-1 pt-0.5">
            <div className="prose prose-invert prose-sm max-w-none text-slate-300">
              <ReactMarkdown>{step.content}</ReactMarkdown>
            </div>
            {step.imageUrl && <ImageViewer src={step.imageUrl} />}
          </div>
        </li>
      ))}
    </ol>
  )
}
