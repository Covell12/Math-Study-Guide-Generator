import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, Clock, Plus, ChevronRight, FileSearch, Trash2 } from 'lucide-react'
import { listJobs, deleteJob } from '../lib/supabase'
import type { Job } from '../lib/types'

function timeAgo(iso: string): string {
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (secs < 60)    return 'just now'
  if (secs < 3600)  return `${Math.floor(secs / 60)}m ago`
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`
  return `${Math.floor(secs / 86400)}d ago`
}

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listJobs()
      .then(setJobs)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  function removeJob(id: string) {
    setJobs(prev => prev.filter(j => j.id !== id))
  }

  const complete   = jobs.filter((j) => j.status === 'complete')
  const inProgress = jobs.filter((j) => !['complete', 'failed'].includes(j.status))
  const failed     = jobs.filter((j) => j.status === 'failed')

  return (
    <div className="min-h-[calc(100vh-3.5rem)] hero-gradient">
      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Header row */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-brand-900 tracking-tight">My Study Guides</h1>
            <p className="text-sm text-slate-500 mt-0.5">All your generated guides in one place</p>
          </div>
          <Link to="/" className="btn-primary text-sm">
            <Plus className="w-4 h-4" />
            New Guide
          </Link>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full spinner" />
          </div>
        )}

        {error && (
          <div className="card p-6 text-center text-sm text-red-600">{error}</div>
        )}

        {!loading && !error && jobs.length === 0 && (
          <div className="card p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-brand-50 flex items-center justify-center mx-auto mb-4">
              <FileSearch className="w-8 h-8 text-brand-400" />
            </div>
            <p className="font-semibold text-brand-900 mb-1">No guides yet</p>
            <p className="text-sm text-slate-500 mb-6">Upload your first homework PDF to get started.</p>
            <Link to="/" className="btn-primary">
              <Plus className="w-4 h-4" />
              Generate a Study Guide
            </Link>
          </div>
        )}

        {/* In-progress section */}
        {inProgress.length > 0 && (
          <section className="mb-8">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">In Progress</h2>
            <div className="space-y-3">
              {inProgress.map((job) => (
                <InProgressRow key={job.id} job={job} onDelete={removeJob} />
              ))}
            </div>
          </section>
        )}

        {/* Completed guides grid */}
        {complete.length > 0 && (
          <section className="mb-8">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Ready to View
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {complete.map((job) => (
                <GuideCard key={job.id} job={job} onDelete={removeJob} />
              ))}
            </div>
          </section>
        )}

        {/* Failed section */}
        {failed.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Failed</h2>
            <div className="space-y-3">
              {failed.map((job) => (
                <InProgressRow key={job.id} job={job} onDelete={removeJob} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

function InProgressRow({ job, onDelete }: { job: Job; onDelete: (id: string) => void }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!confirming) { setConfirming(true); return }
    setDeleting(true)
    try {
      await deleteJob(job.id)
      onDelete(job.id)
    } catch {
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <div className="card p-4 flex items-center gap-4 group">
      <Link to={`/job/${job.id}`} className="flex items-center gap-4 flex-1 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
          {job.status === 'failed'
            ? <span className="text-red-400 text-lg font-bold">!</span>
            : <div className="w-5 h-5 border-2 border-brand-600 border-t-transparent rounded-full spinner" />
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-brand-900 truncate">
            {job.hw_number ?? 'Study Guide'}{job.topic ? ` — ${job.topic}` : ''}
          </p>
          <p className="text-xs text-slate-400">
            {job.course} · {job.status === 'failed' ? (job.error_message?.slice(0, 60) ?? 'Failed') : 'Generating…'}
          </p>
        </div>
      </Link>

      {confirming ? (
        <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 flex-shrink-0">
          <span className="text-xs text-red-700 font-medium">Delete?</span>
          <button onClick={handleDelete} disabled={deleting} className="text-xs font-semibold text-red-600 hover:text-red-800 disabled:opacity-50">
            {deleting ? '…' : 'Yes'}
          </button>
          <button onClick={(e) => { e.preventDefault(); setConfirming(false) }} className="text-xs text-slate-400 hover:text-slate-600">
            No
          </button>
        </div>
      ) : (
        <button
          onClick={handleDelete}
          className="p-1.5 text-slate-200 hover:text-red-400 rounded-md hover:bg-red-50 transition-colors flex-shrink-0 opacity-0 group-hover:opacity-100"
          title="Delete"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}

function GuideCard({ job, onDelete }: { job: Job; onDelete: (id: string) => void }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()

  const hasGuide = !!job.study_guide_data
  const dest = hasGuide ? `/guide/${job.id}` : `/job/${job.id}`

  async function handleDelete(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!confirming) { setConfirming(true); return }
    setDeleting(true)
    try {
      await deleteJob(job.id)
      onDelete(job.id)
    } catch {
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <div
      className="card p-5 flex flex-col gap-3 hover:shadow-lg hover:-translate-y-1 transition-all duration-200 group cursor-pointer relative"
      onClick={() => !confirming && navigate(dest)}
    >
      {/* Top icon + meta */}
      <div className="flex items-start justify-between gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-100 to-blue-100 flex items-center justify-center flex-shrink-0">
          <BookOpen className="w-5 h-5 text-brand-600" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
            Complete
          </span>
          {confirming ? (
            <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg px-2 py-0.5">
              <button onClick={handleDelete} disabled={deleting} className="text-xs font-semibold text-red-600 hover:text-red-800 disabled:opacity-50">
                {deleting ? '…' : 'Delete?'}
              </button>
              <button onClick={(e) => { e.stopPropagation(); setConfirming(false) }} className="text-xs text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>
          ) : (
            <button
              onClick={handleDelete}
              className="p-1 text-slate-200 hover:text-red-400 rounded hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Title */}
      <div className="flex-1">
        <p className="font-semibold text-brand-900 leading-snug line-clamp-2">
          {job.hw_number ?? 'Study Guide'}
          {job.topic ? ` — ${job.topic}` : ''}
        </p>
        {job.course && (
          <p className="text-xs text-slate-500 mt-0.5">{job.course}</p>
        )}
      </div>

      {/* Footer meta */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <span className="flex items-center gap-1 text-xs text-slate-400">
          <Clock className="w-3 h-3" />
          {timeAgo(job.created_at)}
        </span>
        <span className="text-xs text-brand-600 font-medium group-hover:underline">
          {hasGuide ? 'Open guide →' : 'View job →'}
        </span>
      </div>
    </div>
  )
}
