import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Printer, BookOpen } from 'lucide-react'
import 'katex/dist/katex.min.css'
import { getJob } from '../lib/supabase'
import type { Job, StudyGuideData, MethodSection } from '../lib/types'
import { Box, FindYourGap, MermaidDiagram, MathText, ProgressiveHints, SmartMath, WorkedExampleCard } from '../components/StudyGuideComponents'

export default function StudyGuidePage() {
  const { id } = useParams<{ id: string }>()
  const [job, setJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    getJob(id)
      .then(setJob)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen hero-gradient flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full spinner" />
      </div>
    )
  }

  if (error || !job) {
    return (
      <div className="min-h-screen hero-gradient flex items-center justify-center p-6">
        <div className="card max-w-sm w-full p-8 text-center">
          <p className="text-sm text-red-600 mb-4">{error ?? 'Job not found.'}</p>
          <Link to="/" className="btn-secondary justify-center">← Back to home</Link>
        </div>
      </div>
    )
  }

  if (!job.study_guide_data) {
    return (
      <div className="min-h-screen hero-gradient flex items-center justify-center p-6">
        <div className="card max-w-sm w-full p-8 text-center">
          <p className="text-sm text-slate-500">Study guide is still being generated…</p>
          <Link to={`/job/${id}`} className="btn-secondary justify-center mt-4">← Back to job</Link>
        </div>
      </div>
    )
  }

  const guide = job.study_guide_data
  // Grading and regeneration are always available.
  const canGrade = true

  return (
    <>
      {/* Top bar — hidden in print */}
      <div className="no-print sticky top-0 z-20 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4">
          <Link
            to={`/job/${id}`}
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Job page
          </Link>

          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-brand-600 flex-shrink-0" />
            <span className="text-sm font-semibold text-brand-900 truncate">{guide.title}</span>
          </div>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-brand-200 text-brand-700 text-sm font-medium hover:bg-brand-50 transition-colors flex-shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Two-column layout: sidebar (desktop) + content */}
      <div className="max-w-5xl mx-auto px-4 py-6 flex gap-8">
        {/* Sidebar nav — desktop only, hidden in print */}
        <aside className="no-print sg-sidebar hidden lg:block w-48 flex-shrink-0">
          <div className="sticky top-20">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Methods</p>
            <nav className="space-y-1">
              <a href="#how-to-use" className="block text-xs text-slate-500 hover:text-brand-700 hover:bg-brand-50 px-2 py-1 rounded transition-colors">
                How to Use
              </a>
              <a href="#flowchart" className="block text-xs text-slate-500 hover:text-brand-700 hover:bg-brand-50 px-2 py-1 rounded transition-colors">
                Method Flowchart
              </a>
              {guide.sections.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="block text-xs text-slate-600 hover:text-brand-700 hover:bg-brand-50 px-2 py-1.5 rounded transition-colors leading-snug"
                >
                  § {s.methodName}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0">
          {/* Header */}
          <div className="mb-6">
            <h1 style={{ fontFamily: 'var(--font-ui)', fontSize: '1.75rem', fontWeight: 800, color: '#1e3a5f', lineHeight: 1.2, marginBottom: '0.4rem' }}>
              {guide.title}
            </h1>
            <p style={{ fontFamily: 'var(--font-ui)', fontSize: '0.875rem', color: '#6b7280' }}>
              {guide.course} · {guide.instructor} · {guide.term}
            </p>
            {job.attempt_override && (
              <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold">
                ⚡ Dev override
              </span>
            )}
          </div>

          {/* How to Use */}
          <div id="how-to-use">
            <Box variant="classification" title="How to Use This Guide">
              <h3 style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--classify-accent)' }}>
                Problem → Method Mapping
              </h3>

              <table className="sg-map-table">
                <thead>
                  <tr>
                    <th>Problem</th>
                    <th>Method</th>
                    <th>When to use it</th>
                  </tr>
                </thead>
                <tbody>
                  {guide.problemMapping.map((row) => (
                    <tr key={row.problem}>
                      <td style={{ textAlign: 'center', fontWeight: 600 }}>{row.problem}</td>
                      <td>
                        <a href={`#${row.sectionId}`} style={{ color: 'var(--method-accent)', textDecoration: 'underline' }}>
                          {row.method}
                        </a>
                      </td>
                      <td style={{ fontSize: '0.85em' }}>{row.whenToUse}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h3 style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.9rem', margin: '1rem 0 0.5rem', color: 'var(--classify-accent)' }}>
                Steps
              </h3>
              <ol>
                <li><strong>Read the problem.</strong> Find its type in the table above.</li>
                <li><strong>Open the matching section</strong> (click the method name). Each has an example, hints, and a diagnostic.</li>
                <li><strong>Do "Your Turn."</strong> Click hints only if stuck — each reveal costs you problem-solving practice.</li>
                <li><strong>Run "Find Your Gap."</strong> A wrong diagnostic answer pinpoints exactly what you need to review.</li>
                <li><strong>Read Insight and Common Error.</strong> These patterns appear on exams.</li>
              </ol>

              <p style={{ marginTop: '0.75rem', fontSize: '0.9em' }}>
                <strong>Estimated time:</strong> {guide.estimatedHours} hours total (~20–30 min per method section)
              </p>
            </Box>
          </div>

          {/* Flowchart */}
          <div id="flowchart" className="sg-section">
            <div className="sg-section-title">Method Selection Flowchart</div>
            <p style={{ fontFamily: 'var(--font-ui)', fontSize: '0.85rem', color: '#6b7280', marginBottom: '0.75rem' }}>
              Follow this tree when you don't know which method to use.
            </p>
            <div className="sg-box sg-box--gap" style={{ padding: '1rem' }}>
              <MermaidDiagram chart={guide.flowchartMermaid} />
            </div>
          </div>

          {/* Method sections */}
          {guide.sections.map((section) => (
            <MethodSectionView key={section.id} section={section} jobId={id!} canGrade={canGrade} />
          ))}

          {/* Answer Sheet — primarily for the printed PDF (last page) */}
          <AnswerSheet guide={guide} />
        </main>
      </div>
    </>
  )
}

// ── AnswerSheet ────────────────────────────────────────────────────────────
// Collects every "Your Turn" answer into one section. On screen it's a
// collapsible reveal; in print it forces onto its own final page.

function AnswerSheet({ guide }: { guide: StudyGuideData }) {
  const [open, setOpen] = useState(false)
  const rows = guide.sections.flatMap((s) =>
    s.yourTurn.map((y) => ({ problem: y.problemNumber, method: s.methodName, answer: y.answer })),
  ).sort((a, b) => a.problem.localeCompare(b.problem, undefined, { numeric: true }))

  if (rows.length === 0) return null

  return (
    <div id="answer-sheet" className="sg-answer-sheet">
      <div className="sg-section-title">Answer Sheet</div>
      <p className="sg-section-subtitle no-print">
        Final answers to every "Your Turn" problem. Check your work after attempting them.
      </p>

      <button className="sg-hint-btn no-print" onClick={() => setOpen((o) => !o)} style={{ marginBottom: '0.75rem' }}>
        {open ? 'Hide answers' : 'Reveal all answers'}
      </button>

      <div className={open ? '' : 'no-screen'}>
        <table className="sg-map-table">
          <thead>
            <tr><th>Problem</th><th>Method</th><th>Answer</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.problem}>
                <td style={{ textAlign: 'center', fontWeight: 600 }}>{r.problem}</td>
                <td>{r.method}</td>
                <td><SmartMath>{r.answer}</SmartMath></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── MethodSectionView ──────────────────────────────────────────────────────

function MethodSectionView({ section, jobId, canGrade }: { section: MethodSection; jobId: string; canGrade: boolean }) {
  return (
    <div id={section.id} className="sg-section">
      <div className="sg-section-title">
        {section.methodName}
      </div>
      <p className="sg-section-subtitle">
        Used for problem{section.problems.length > 1 ? 's' : ''}: {section.problems.join(', ')}
      </p>

      {/* 1. Classification */}
      <Box variant="classification">
        <p style={{ marginBottom: '0.4rem' }}><strong>Use when:</strong> <MathText>{section.classification.whenToUse}</MathText></p>
        <p><strong>Does not apply:</strong> <MathText>{section.classification.doesNotApply}</MathText></p>
      </Box>

      {/* 2. Method */}
      <Box variant="method">
        <p style={{ marginBottom: '0.5rem' }}><strong>Recipe:</strong></p>
        <ol>
          {section.method.recipe.map((step, i) => (
            <li key={i}><MathText>{step}</MathText></li>
          ))}
        </ol>
        <p style={{ marginTop: '0.75rem' }}>
          <strong>Why it works:</strong> <MathText>{section.method.whyItWorks}</MathText>
        </p>
      </Box>

      {/* 3. Worked Example (regenerable) */}
      <WorkedExampleCard
        jobId={jobId}
        sectionId={section.id}
        initial={section.workedExample}
        canRegenerate={canGrade}
      />

      {/* 4. Your Turn (one per homework problem) */}
      {section.yourTurn.map((item) => (
        <ProgressiveHints
          key={item.problemNumber}
          jobId={jobId}
          sectionId={section.id}
          problemNumber={item.problemNumber}
          statement={item.statement}
          hints={item.hints}
          answer={item.answer}
          explanation={item.explanation}
          canGrade={canGrade}
        />
      ))}

      {/* 5. Find Your Gap */}
      <FindYourGap
        methodName={section.methodName}
        diagnostics={section.findYourGap.diagnostics}
        gapMessage={section.findYourGap.gapMessage}
      />

      {/* 6. Insight */}
      <Box variant="insight">
        <MathText>{section.insight}</MathText>
      </Box>

      {/* 7. Common Error */}
      <Box variant="error">
        <p style={{ marginBottom: '0.4rem' }}>
          <strong>Wrong: </strong>
          <span className="sg-strike"><MathText>{section.commonError.wrong}</MathText></span>
        </p>
        <p style={{ marginBottom: '0.4rem' }}>
          <strong>Correct: </strong><MathText>{section.commonError.correct}</MathText>
        </p>
        <p style={{ fontSize: '0.9em', color: '#6b7280' }}>
          <strong>Remember: </strong><MathText>{section.commonError.memoryAid}</MathText>
        </p>
      </Box>

      {/* Optional: Proof Scaffolding */}
      {section.proofScaffolding && (
        <Box variant="proof" title="Proof Scaffolding">
          <p><strong>What to show:</strong> <MathText>{section.proofScaffolding.whatToShow}</MathText></p>
          <p style={{ marginTop: '0.4rem' }}><strong>Suggested approach:</strong> <MathText>{section.proofScaffolding.suggestedApproach}</MathText></p>
          <ol style={{ marginTop: '0.4rem' }}>
            {section.proofScaffolding.checkpoints.map((cp, i) => (
              <li key={i}><MathText>{cp}</MathText></li>
            ))}
          </ol>
        </Box>
      )}
    </div>
  )
}
