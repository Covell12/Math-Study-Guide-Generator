import { useState } from 'react'
import { PenLine, Loader2, FlaskConical } from 'lucide-react'
import { submitAttempt } from '../lib/supabase'
import type { Job } from '../lib/types'

interface Props {
  job: Job
  onUnlocked: (updatedJob: Job) => void
}

export default function AttemptGate({ job, onUnlocked }: Props) {
  const [loading, setLoading] = useState(false)

  async function handleAttempt(isOverride = false) {
    setLoading(true)
    try {
      const updated = await submitAttempt(job.id, isOverride)
      onUnlocked(updated)
    } catch (err) {
      console.error('Failed to submit attempt:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card overflow-hidden">
      {/* Header band */}
      <div className="bg-gradient-to-r from-brand-900 to-brand-700 px-7 py-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
            <PenLine className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Your study guide is ready</h2>
            <p className="text-xs text-white/70 mt-0.5">One step before you download</p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="px-7 py-6">
        <p className="text-sm text-slate-600 leading-relaxed mb-2">
          This guide is most powerful <em>after</em> you've worked through the problems yourself. The micro-diagnostics are designed to reveal exactly which step tripped you up — but only if you've tried first.
        </p>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          Take 20–30 minutes on the homework, then come back. Your download will be waiting.
        </p>

        {/* Checklist */}
        <div className="bg-brand-50 rounded-xl p-4 mb-6 space-y-2">
          {[
            'Read each problem carefully',
            "Write your attempt — even if you're unsure",
            'Note which steps felt uncertain',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5 text-sm text-brand-800">
              <div className="w-4 h-4 rounded border-2 border-brand-300 mt-0.5 flex-shrink-0" />
              {item}
            </div>
          ))}
        </div>

        {/* Primary CTA */}
        <button
          onClick={() => handleAttempt(false)}
          disabled={loading}
          className="btn-primary w-full justify-center py-3 text-base mb-3"
        >
          {loading
            ? <Loader2 className="w-4 h-4 spinner" />
            : <PenLine className="w-4 h-4" />
          }
          I've attempted the problems — unlock my guide
        </button>

        {/* Dev override */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => handleAttempt(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
            title="Skip the attempt gate — for testing only"
          >
            <FlaskConical className="w-3 h-3" />
            Override (dev testing)
          </button>
        </div>
      </div>
    </div>
  )
}
