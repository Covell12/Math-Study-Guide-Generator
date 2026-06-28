import { Lock, BookOpen, FileText, CheckSquare, ExternalLink, Zap, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Job } from '../lib/types'

interface Props {
  job: Job
}

export default function ArtifactSection({ job }: Props) {
  const hasGuide = !!job.study_guide_data

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-brand-900">Your Materials</h2>
        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
          {job.attempt_override
            ? <><Zap className="w-3 h-3 text-amber-500" /> Dev override</>
            : <><Check className="w-3 h-3 text-green-500" /> Attempt submitted</>}
        </span>
      </div>

      {/* Study Guide — Phase 1, web-rendered */}
      <ArtifactCard
        label="Study Guide"
        description="Method walkthroughs, worked examples, micro-diagnostics, and progressive hints — organized by technique."
        theme="bg-gradient-to-br from-brand-50 to-blue-50"
        accent="border-brand-200"
        icon={<BookOpen className="w-5 h-5 text-brand-600" />}
        phase={1}
        action={
          hasGuide ? (
            <Link
              to={`/guide/${job.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors shadow-sm"
            >
              <BookOpen className="w-4 h-4" />
              View Study Guide
              <ExternalLink className="w-3 h-3 opacity-70" />
            </Link>
          ) : (
            <p className="text-xs text-slate-400">Awaiting generation…</p>
          )
        }
      />

      {/* Solutions Manual — Phase 2 */}
      <ArtifactCard
        label="Solutions Manual"
        description="Full worked solutions with step-by-step algebra, verification checks, and insight callouts for every problem."
        theme="bg-gradient-to-br from-amber-50 to-orange-50"
        accent="border-amber-200"
        icon={<FileText className="w-5 h-5 text-amber-600" />}
        phase={2}
        action={null}
      />

      {/* Answer Sheet — Phase 2 */}
      <ArtifactCard
        label="Answer Sheet"
        description="One-page quick-check table with final answers for every problem and sub-part. No work shown."
        theme="bg-gradient-to-br from-amber-50 to-yellow-50"
        accent="border-yellow-200"
        icon={<CheckSquare className="w-5 h-5 text-yellow-600" />}
        phase={2}
        action={null}
      />
    </div>
  )
}

interface CardProps {
  label: string
  description: string
  theme: string
  accent: string
  icon: React.ReactNode
  phase: 1 | 2
  action: React.ReactNode
}

function ArtifactCard({ label, description, theme, accent, icon, phase, action }: CardProps) {
  const isPhase2 = phase === 2

  return (
    <div
      className={`relative rounded-2xl border p-5 transition-all ${theme} ${accent} ${isPhase2 ? 'opacity-60' : ''}`}
    >
      {isPhase2 && (
        <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 text-xs font-semibold">
          Phase 2
        </div>
      )}

      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-white border border-white/80 shadow-sm flex items-center justify-center flex-shrink-0">
          {isPhase2 ? <Lock className="w-4 h-4 text-slate-400" /> : icon}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-brand-900 mb-0.5">{label}</p>
          <p className="text-xs text-slate-500 leading-relaxed">{description}</p>

          <div className="mt-4">
            {isPhase2 ? (
              <p className="text-xs text-slate-400 italic">
                Coming in Phase 2 — gated by account type or timed release.
              </p>
            ) : (
              action
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
