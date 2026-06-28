import { useEffect, useRef, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Calendar, BookOpen, User, FlaskConical, Check, Trash2, X, Clock } from 'lucide-react'
import { getJob, subscribeToJob, deleteJob } from '../lib/supabase'
import { addNotification } from '../lib/notifications'
import type { Job } from '../lib/types'
import ProgressRail from '../components/ProgressRail'
import ArtifactSection from '../components/ArtifactSection'

export default function JobPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [job, setJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const notifiedRef = useRef(false)

  useEffect(() => {
    if (!id) return

    getJob(id)
      .then(setJob)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))

    const unsubscribe = subscribeToJob(id, async (updated) => {
      // Supabase Realtime truncates large JSON columns — refetch the full row
      // when the job completes so study_guide_data is always present.
      if (updated.status === 'complete' && !updated.study_guide_data) {
        try {
          const fresh = await getJob(id)
          setJob((prev) => {
            if (!notifiedRef.current && prev?.status !== 'complete') {
              notifiedRef.current = true
              const title = [fresh.hw_number, fresh.topic].filter(Boolean).join(' — ') || 'Study Guide'
              addNotification(`${title} is ready!`, fresh.id)
            }
            return fresh
          })
        } catch { /* ignore, will retry on next update */ }
        return
      }
      setJob((prev) => {
        if (!notifiedRef.current && prev?.status !== 'complete' && updated.status === 'complete') {
          notifiedRef.current = true
          const title = [updated.hw_number, updated.topic].filter(Boolean).join(' — ') || 'Study Guide'
          addNotification(`${title} is ready!`, updated.id)
        }
        return updated
      })
    })

    return unsubscribe
  }, [id])

  async function handleDelete() {
    if (!id) return
    setDeleting(true)
    try {
      await deleteJob(id)
      navigate('/dashboard', { replace: true })
    } catch (e) {
      setDeleting(false)
      setConfirmDelete(false)
      alert(e instanceof Error ? e.message : 'Delete failed.')
    }
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] hero-gradient flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full spinner" />
      </div>
    )
  }

  if (error || !job) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] hero-gradient flex items-center justify-center p-6">
        <div className="card max-w-sm w-full p-8 text-center">
          <p className="text-sm text-red-600 mb-4">{error ?? 'Job not found.'}</p>
          <Link to="/" className="btn-secondary justify-center">
            ← Back to home
          </Link>
        </div>
      </div>
    )
  }

  const isInProgress = !['complete', 'failed'].includes(job.status)
  const isComplete = job.status === 'complete'
  const showArtifacts = isComplete

  return (
    <div className="min-h-[calc(100vh-3.5rem)] hero-gradient page-enter">
      <div className="max-w-4xl mx-auto px-6 py-10">
        {/* Back link */}
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-700 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          My Guides
        </Link>

        {/* Job header */}
        <div className="card p-6 mb-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-brand-900 mb-1">
                {job.hw_number ?? 'Study Guide'} — {job.topic ?? 'Math'}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                {job.course && (
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" /> {job.course}
                  </span>
                )}
                {job.instructor && (
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5" /> {job.instructor}
                  </span>
                )}
                {job.term && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> {job.term}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <StatusBadge status={job.status} />

              {/* Delete / Cancel button */}
              {!confirmDelete ? (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="p-1.5 text-slate-300 hover:text-red-500 rounded-md hover:bg-red-50 transition-colors"
                  title={isInProgress ? 'Cancel generation' : 'Delete guide'}
                >
                  {isInProgress ? <X className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                </button>
              ) : (
                <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                  <span className="text-xs text-red-700 font-medium">
                    {isInProgress ? 'Cancel?' : 'Delete?'}
                  </span>
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="text-xs font-semibold text-red-600 hover:text-red-800 transition-colors disabled:opacity-50"
                  >
                    {deleting ? '…' : 'Yes'}
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          </div>

          {job.input_filename && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-400">
              <FlaskConical className="w-3.5 h-3.5" />
              Source: {job.input_filename}
            </div>
          )}
        </div>

        {/* Two-column layout on wider screens */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left: Progress rail */}
          <div className="lg:col-span-2">
            <ProgressRail job={job} />
          </div>

          {/* Right: Gate or Artifacts */}
          <div className="lg:col-span-3 space-y-4">
            {isInProgress && (
              <div className="card p-6">
                <div className="text-center py-8">
                  <div className="w-12 h-12 rounded-full bg-brand-100 flex items-center justify-center mx-auto mb-4">
                    <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full spinner" />
                  </div>
                  <p className="text-sm font-semibold text-brand-900 mb-1">Generating your study guide…</p>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto mb-4">
                    This page updates automatically. You can close it and come back — your guide will be waiting.
                  </p>
                  <GenerationTimer createdAt={job.created_at} status={job.status} />
                </div>
              </div>
            )}

            {showArtifacts && (
              <ArtifactSection job={job} />
            )}

            {job.status === 'failed' && (
              <div className="card p-6">
                <p className="text-sm font-semibold text-red-700 mb-2">Generation failed</p>
                <p className="text-xs text-slate-500 mb-4">
                  {job.error_message ?? 'Something went wrong during generation.'}
                </p>
                <Link to="/" className="btn-primary text-sm">
                  Try again with a new upload
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Typical cumulative seconds elapsed by stage start
const STAGE_ELAPSED: Record<string, number> = {
  pending:     0,
  extracting:  5,
  classifying: 25,
  generating:  50,
  verifying:   160,
}
const TOTAL_ESTIMATE = 175 // seconds

function GenerationTimer({ createdAt, status }: { createdAt: string; status: Job['status'] }) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const start = new Date(createdAt).getTime()
    const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [createdAt])

  const stageFloor = STAGE_ELAPSED[status] ?? 0
  const remaining = Math.max(0, TOTAL_ESTIMATE - Math.max(elapsed, stageFloor))
  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60

  const elapsedMins = Math.floor(elapsed / 60)
  const elapsedSecs = elapsed % 60
  const elapsedStr = elapsedMins > 0 ? `${elapsedMins}m ${elapsedSecs}s` : `${elapsedSecs}s`

  const remainingStr = remaining === 0
    ? 'any moment now…'
    : mins > 0
      ? `~${mins}m ${secs}s remaining`
      : `~${secs}s remaining`

  return (
    <div className="inline-flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-2.5 border border-slate-100">
      <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
      <span className="text-xs text-slate-500">{elapsedStr} elapsed</span>
      <span className="w-px h-3 bg-slate-200" />
      <span className="text-xs font-medium text-brand-600">{remainingStr}</span>
    </div>
  )
}

function StatusBadge({ status }: { status: Job['status'] }) {
  const config: Record<Job['status'], { label: string; classes: string }> = {
    pending:     { label: 'Pending',     classes: 'bg-slate-100 text-slate-500' },
    extracting:  { label: 'Extracting',  classes: 'bg-blue-100 text-blue-700' },
    classifying: { label: 'Classifying', classes: 'bg-blue-100 text-blue-700' },
    generating:  { label: 'Generating',  classes: 'bg-purple-100 text-purple-700' },
    verifying:   { label: 'Verifying',   classes: 'bg-yellow-100 text-yellow-700' },
    complete:    { label: 'Complete',    classes: 'bg-green-100 text-green-700' },
    failed:      { label: 'Failed',      classes: 'bg-red-100 text-red-700' },
  }

  const { label, classes } = config[status]

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${classes}`}>
      {status === 'complete' && <Check className="w-3 h-3" />}
      {label}
    </span>
  )
}
