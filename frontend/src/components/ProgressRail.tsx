import { Check, Loader2, Clock } from 'lucide-react'
import type { Job, JobStatus } from '../lib/types'
import { JOB_STAGES } from '../lib/types'

const STAGE_ORDER: JobStatus[] = [
  'extracting', 'classifying', 'generating', 'verifying', 'complete',
]

function stageIndex(status: JobStatus): number {
  return STAGE_ORDER.indexOf(status)
}

interface Props {
  job: Job
}

export default function ProgressRail({ job }: Props) {
  const currentIdx = stageIndex(job.status)
  const isFailed = job.status === 'failed'

  return (
    <div className="card p-6">
      <h2 className="text-base font-semibold text-brand-900 mb-6">Generation Progress</h2>

      <div className="relative space-y-0">
        {JOB_STAGES.map((stage, i) => {
          const stageIdx = STAGE_ORDER.indexOf(stage.key)
          const isDone    = currentIdx > stageIdx && !isFailed
          const isActive  = currentIdx === stageIdx && !isFailed
          const isPending = currentIdx < stageIdx && !isFailed

          return (
            <div key={stage.key} className="relative flex gap-4 pb-6 last:pb-0">
              {/* Connector line */}
              {i < JOB_STAGES.length - 1 && (
                <div
                  className={`absolute left-4 top-8 bottom-0 w-0.5 transition-colors duration-500 ${
                    isDone ? 'bg-brand-400' : 'bg-slate-200'
                  }`}
                />
              )}

              {/* Icon */}
              <div className="relative flex-shrink-0">
                <div
                  className={`
                    w-8 h-8 rounded-full flex items-center justify-center transition-all duration-500
                    ${isDone   ? 'bg-brand-600' : ''}
                    ${isActive ? 'bg-brand-600 pulse-ring' : ''}
                    ${isPending || isFailed ? 'bg-slate-100 border-2 border-slate-200' : ''}
                  `}
                >
                  {isDone   && <Check   className="w-4 h-4 text-white" strokeWidth={2.5} />}
                  {isActive && <Loader2 className="w-4 h-4 text-white spinner" />}
                  {isPending && <Clock  className="w-3.5 h-3.5 text-slate-400" />}
                </div>
              </div>

              {/* Label */}
              <div className="pt-0.5">
                <p
                  className={`text-sm font-semibold transition-colors duration-300 ${
                    isDone    ? 'text-brand-700' :
                    isActive  ? 'text-brand-900' :
                    'text-slate-400'
                  }`}
                >
                  {stage.label}
                </p>
                {isActive && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {job.stage_detail ?? stage.description}
                  </p>
                )}
                {isDone && <p className="text-xs text-brand-600 mt-0.5">Complete</p>}
              </div>
            </div>
          )
        })}

        {/* Failed state */}
        {isFailed && (
          <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200">
            <p className="text-sm font-semibold text-red-700 mb-1">Generation failed</p>
            <p className="text-xs text-red-600">
              {job.error_message ?? 'An unexpected error occurred. Please try uploading again.'}
            </p>
          </div>
        )}
      </div>

      {job.status === 'pending' && (
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-3.5 h-3.5 spinner text-brand-500" />
          Initializing pipeline…
        </div>
      )}
    </div>
  )
}
