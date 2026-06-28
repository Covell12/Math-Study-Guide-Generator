import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Loader2, AlertCircle, GitBranch, Microscope, Lightbulb, TriangleAlert, Target, AlertTriangle } from 'lucide-react'
import { UploadZone } from '../components/UploadCard'
import ParamsForm from '../components/ParamsForm'
import { uploadJobFile, createJob, startProcessing } from '../lib/supabase'
import type { JobParams } from '../lib/types'

type UploadMode = 'combined' | 'separate' | 'problem-only'

const DEMO_PARAMS: Partial<JobParams> = {
  course:       'Physics 1: Mechanics',
  hw_number:    'Week 1',
  topic:        'Kinematics',
  instructor:   'Maxwell Coleman',
  student_name: 'Covell Bernstein',
  term:         'Summer 2026',
  textbook:     '',
  sections:     '',
}

export default function HomePage() {
  const navigate = useNavigate()

  const [uploadMode, setUploadMode] = useState<UploadMode>('combined')
  const [problemFile, setProblemFile] = useState<File | null>(null)
  const [answersFile, setAnswersFile] = useState<File | null>(null)
  const [params, setParams] = useState<Partial<JobParams>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Secret demo-fill code: typing "123454" anywhere on the page auto-fills the form
  useEffect(() => {
    let buffer = ''
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        buffer = ''
        return
      }
      buffer += e.key
      if (buffer.length > 6) buffer = buffer.slice(-6)
      if (buffer === '123454') {
        setParams(DEMO_PARAMS)
        buffer = ''
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function validateParams(): string | null {
    const required: (keyof JobParams)[] = ['course', 'hw_number', 'topic']
    for (const key of required) {
      if (!params[key]?.trim()) return `Please fill in the "${key.replace('_', ' ')}" field.`
    }
    return null
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!problemFile) return setError('Please upload your homework file.')
    if (uploadMode === 'separate' && !answersFile) return setError('Please upload your answers/work file, or switch to a different mode.')
    const paramError = validateParams()
    if (paramError) return setError(paramError)

    setLoading(true)
    try {
      const jobId = crypto.randomUUID()

      const inputRef = await uploadJobFile(jobId, problemFile, 'input')
      const answersRef = (uploadMode === 'separate' && answersFile)
        ? await uploadJobFile(jobId, answersFile, 'answers')
        : null

      await createJob(
        jobId,
        {
          hw_number:    params.hw_number    ?? '',
          course:       params.course       ?? '',
          topic:        params.topic        ?? '',
          instructor:   params.instructor   ?? '',
          term:         params.term         ?? '',
          student_name: params.student_name ?? '',
          textbook:     params.textbook     ?? '',
          sections:     params.sections     ?? '',
        },
        inputRef,
        problemFile.name,
        answersRef ?? undefined,
      )

      await startProcessing(jobId)
      navigate(`/job/${jobId}`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] hero-gradient page-enter">
      <div className="max-w-3xl mx-auto px-6 py-12">
        {/* Page header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-100 text-brand-700 text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            AI-Powered Study Materials
          </div>
          <h1 className="text-4xl font-bold text-brand-900 tracking-tight mb-3">
            Generate Your Study Guide
          </h1>
          <p className="text-slate-500 text-lg max-w-md mx-auto leading-relaxed">
            Upload your homework and get a personalized study guide with method walkthroughs, worked examples, and micro-diagnostics.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="card p-7 space-y-7">

            {/* ── Step 1: Upload mode ── */}
            <div>
              <h2 className="text-base font-semibold text-brand-900 mb-3 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-brand-600 text-white text-xs flex items-center justify-center font-bold">1</span>
                Upload Your Work
              </h2>

              {/* Mode selector */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                {([
                  { value: 'combined',      label: 'Q + A combined',  sub: 'One file with questions & your work (recommended)' },
                  { value: 'separate',      label: 'Separate files',  sub: 'Problem set + your work as two separate uploads' },
                  { value: 'problem-only',  label: 'Questions only',  sub: 'Just the problem set — no answers (not recommended)' },
                ] as { value: UploadMode; label: string; sub: string }[]).map(({ value, label, sub }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => { setUploadMode(value); setProblemFile(null); setAnswersFile(null) }}
                    className={`text-left p-3 rounded-xl border-2 transition-all text-xs ${
                      uploadMode === value
                        ? 'border-brand-500 bg-brand-50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p className={`font-semibold mb-0.5 ${uploadMode === value ? 'text-brand-700' : 'text-slate-700'}`}>{label}</p>
                    <p className="text-slate-400 leading-snug">{sub}</p>
                  </button>
                ))}
              </div>

              {/* Problem-only warning */}
              {uploadMode === 'problem-only' && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 mb-4 text-xs text-amber-800">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
                  <span>
                    <strong>Not recommended.</strong> Without your work, the AI can't calibrate the study guide to your specific mistakes. Hints and diagnostics will be generic rather than targeted.
                  </span>
                </div>
              )}

              {/* Upload zones */}
              {uploadMode === 'combined' && (
                <UploadZone
                  file={problemFile}
                  onChange={setProblemFile}
                  label="Drop your homework here (questions + your work)"
                  hint="PDF, PNG, or JPEG · max 20 MB"
                />
              )}

              {uploadMode === 'separate' && (
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-medium text-slate-600 mb-1.5">Problem set</p>
                    <UploadZone
                      file={problemFile}
                      onChange={setProblemFile}
                      label="Drop the printed problem set here"
                      hint="PDF, PNG, or JPEG · max 20 MB"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-600 mb-1.5">Your work / answers</p>
                    <UploadZone
                      file={answersFile}
                      onChange={setAnswersFile}
                      label="Drop your written or typed answers here"
                      hint="PDF, PNG, or JPEG · max 20 MB"
                    />
                  </div>
                </div>
              )}

              {uploadMode === 'problem-only' && (
                <UploadZone
                  file={problemFile}
                  onChange={setProblemFile}
                  label="Drop the problem set here"
                  hint="PDF, PNG, or JPEG · max 20 MB"
                />
              )}
            </div>

            <div className="border-t border-slate-100" />

            {/* ── Step 2: Assignment details ── */}
            <div>
              <h2 className="text-base font-semibold text-brand-900 mb-4 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-brand-600 text-white text-xs flex items-center justify-center font-bold">2</span>
                Assignment Details
              </h2>
              <ParamsForm params={params} onChange={setParams} />
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-3.5 text-base"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 spinner" />
                  Uploading &amp; starting generation…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Study Guide
                </>
              )}
            </button>

            <p className="text-center text-xs text-slate-400">
              Generation takes 2–5 minutes · You'll see a live progress tracker
            </p>
          </div>
        </form>

        {/* Feature pills */}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {[
            { icon: GitBranch,     label: 'Method Selection Flowchart' },
            { icon: Microscope,    label: 'Micro-Diagnostics' },
            { icon: Lightbulb,     label: 'Worked Examples' },
            { icon: TriangleAlert, label: 'Common Error Boxes' },
            { icon: Target,        label: 'Progressive Hints' },
          ].map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs text-slate-600 shadow-sm"
            >
              <Icon className="w-3.5 h-3.5 text-brand-500" />
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
