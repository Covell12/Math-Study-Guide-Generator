import { useEffect, useRef, useState, type ReactNode } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { Check, X, RotateCcw, Eye, Loader2, RefreshCw } from 'lucide-react'
import type { MethodSection } from '../lib/types'
import { gradeAnswer, regenerateExample, type WorkedExample as WorkedExampleData } from '../lib/supabase'

// ── Safe KaTeX wrappers ──────────────────────────────────────────────────────
// Render through katex directly with throwOnError:false so malformed input never
// crashes the page — it degrades to the raw source rendered inline instead.

// Repair the most common LaTeX defects models emit before handing to KaTeX.
function normalizeLatex(s: string): string {
  return s
    // Over-escaped commands: "\\frac" → "\frac". A genuine line break is "\\"
    // followed by whitespace/end, which this leaves untouched.
    .replace(/\\\\(?=[a-zA-Z])/g, '\\')
}

function renderKatex(math: string, displayMode: boolean): { html: string } | null {
  try {
    return {
      html: katex.renderToString(normalizeLatex(math), {
        displayMode,
        throwOnError: false,
        strict: false,
        errorColor: '#b91c1c',
      }),
    }
  } catch {
    return null
  }
}

function SafeInline({ math }: { math: string }) {
  const r = renderKatex(math, false)
  if (!r) return <span className="sg-math-raw">{math}</span>
  return <span dangerouslySetInnerHTML={{ __html: r.html }} />
}
function SafeBlock({ math }: { math: string }) {
  const r = renderKatex(math, true)
  if (!r) return <span className="sg-math-raw">{math}</span>
  return <div dangerouslySetInnerHTML={{ __html: r.html }} />
}

// Strip a single pair of outer math delimiters, if the whole string is wrapped.
function stripOuterDelims(s: string): string {
  const t = s.trim()
  if (t.startsWith('\\[') && t.endsWith('\\]')) return t.slice(2, -2).trim()
  if (t.startsWith('\\(') && t.endsWith('\\)')) return t.slice(2, -2).trim()
  if (t.startsWith('$$') && t.endsWith('$$')) return t.slice(2, -2).trim()
  if (t.startsWith('$')  && t.endsWith('$') && t.length > 1) return t.slice(1, -1).trim()
  return t
}

// Does this string contain any math delimiters at all?
const DELIM_RE = /\\\(|\\\[|\$/
function hasDelims(s: string): boolean {
  return DELIM_RE.test(s)
}

// Heuristic: is this delimiter-free string actually prose (a sentence) rather
// than a single math expression? Feeding prose to KaTeX renders it as italic,
// space-stripped math — the bug we want to avoid. We strip LaTeX commands, then
// count real words: 3+ multi-letter words means it's prose.
function looksLikeProse(s: string): boolean {
  const withoutCommands = s.replace(/\\[a-zA-Z]+/g, ' ')
  const words = withoutCommands.match(/[A-Za-z]{3,}/g) ?? []
  return words.length >= 3
}

// ── MathText ───────────────────────────────────────────────────────────────
// Renders a prose string that may interleave inline/display LaTeX in any of the
// delimiter styles models actually emit: \(...\), \[...\], $...$, $$...$$.
// It ALSO catches "bare" LaTeX the model left in prose without any delimiters
// (e.g. "speed \nu_1" or "the value x^2") and renders just those tokens.

const SPLIT_RE = /(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g

// A self-contained bare math token sitting in prose:
//   • a backslash command with optional {…} args and _/^ scripts: \nu_1, \frac{a}{b}, \sqrt{x}
//   • a variable/number carrying a sub/superscript: x^2, v_1, T_{max}
const BARE_MATH = /\\[a-zA-Z]+(?:\{[^{}]*\}|\^(?:\{[^{}]*\}|[A-Za-z0-9]+)|_(?:\{[^{}]*\}|[A-Za-z0-9]+))*|[A-Za-z0-9](?:\^(?:\{[^{}]*\}|[A-Za-z0-9]+)|_(?:\{[^{}]*\}|[A-Za-z0-9]+))+/g

function renderProse(text: string, keyBase: number): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let k = 0
  let m: RegExpExecArray | null
  BARE_MATH.lastIndex = 0
  while ((m = BARE_MATH.exec(text)) !== null) {
    if (m.index > last) out.push(<span key={`${keyBase}-t${k++}`}>{text.slice(last, m.index)}</span>)
    out.push(<SafeInline key={`${keyBase}-m${k++}`} math={m[0]} />)
    last = m.index + m[0].length
  }
  if (out.length === 0) return [<span key={`${keyBase}-t0`}>{text}</span>]
  if (last < text.length) out.push(<span key={`${keyBase}-t${k++}`}>{text.slice(last)}</span>)
  return out
}

export function MathText({ children }: { children: string }) {
  if (children == null) return null
  const parts = String(children).split(SPLIT_RE)
  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null
        if (part.startsWith('\\[') && part.endsWith('\\]')) return <SafeBlock  key={i} math={part.slice(2, -2)} />
        if (part.startsWith('\\(') && part.endsWith('\\)')) return <SafeInline key={i} math={part.slice(2, -2)} />
        if (part.startsWith('$$') && part.endsWith('$$'))   return <SafeBlock  key={i} math={part.slice(2, -2)} />
        if (part.startsWith('$')  && part.endsWith('$') && part.length > 1) return <SafeInline key={i} math={part.slice(1, -1)} />
        return <span key={i}>{renderProse(part, i)}</span>
      })}
    </>
  )
}

// ── SmartMath ────────────────────────────────────────────────────────────────
// For fields the schema intends to be "pure LaTeX" (problem, answer, statement)
// but which the AI sometimes fills with prose + delimiters. If delimiters are
// present we treat it as mixed prose (MathText); otherwise as a single math
// expression, rendered safely.

export function SmartMath({ children, block = false }: { children: string; block?: boolean }) {
  const raw = (children ?? '').toString().trim()
  if (!raw) return null
  // Mixed prose with delimiters, or plain prose with no math → render as text.
  if (hasDelims(raw) || looksLikeProse(raw)) return <MathText>{raw}</MathText>
  const math = stripOuterDelims(raw)
  return block ? <SafeBlock math={math} /> : <SafeInline math={math} />
}

// ── Box ────────────────────────────────────────────────────────────────────

const BOX_TITLES: Record<string, string> = {
  classification: 'Classification',
  method:         'Method',
  example:        'Worked Example',
  hint:           'Hint',
  insight:        'Insight',
  error:          'Common Error',
  proof:          'Proof Scaffolding',
  gap:            'Find Your Gap',
}

interface BoxProps {
  variant: keyof typeof BOX_TITLES
  title?: string
  children: ReactNode
}

export function Box({ variant, title, children }: BoxProps) {
  return (
    <section className={`sg-box sg-box--${variant}`}>
      <p className="sg-box__title">{title ?? BOX_TITLES[variant]}</p>
      {children}
    </section>
  )
}

// ── FindYourGap ────────────────────────────────────────────────────────────

interface FindYourGapProps {
  methodName: string
  diagnostics: MethodSection['findYourGap']['diagnostics']
  gapMessage: string
}

export function FindYourGap({ methodName, diagnostics, gapMessage }: FindYourGapProps) {
  return (
    <section className="sg-box sg-box--gap">
      <p className="sg-box__title">Find Your Gap — {methodName}</p>
      {diagnostics.map((d) => (
        <div className="gap__diagnostic" key={d.step}>
          <p>
            <strong>Step {d.step} Diagnostic: </strong>
            <MathText>{d.prompt}</MathText>
          </p>
          <div className="gap__answer">
            <SmartMath>{d.answer}</SmartMath>
          </div>
        </div>
      ))}
      {gapMessage && (
        <p style={{ marginTop: '0.75rem', fontStyle: 'italic', fontSize: '0.9em' }}>
          {gapMessage}
        </p>
      )}
    </section>
  )
}

// ── MermaidDiagram ─────────────────────────────────────────────────────────

interface MermaidProps {
  chart: string
}

export function MermaidDiagram({ chart }: MermaidProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!ref.current) return
    let cancelled = false

    import('mermaid').then(({ default: mermaid }) => {
      if (cancelled) return
      mermaid.initialize({
        startOnLoad: false,
        theme: 'base',
        themeVariables: {
          primaryColor: '#EFF6FF',
          primaryTextColor: '#1e3a5f',
          primaryBorderColor: '#3b82f6',
          lineColor: '#94a3b8',
          secondaryColor: '#ECFDF5',
          tertiaryColor: '#FEF3C7',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          fontSize: '14px',
        },
        flowchart: {
          curve: 'basis',
          padding: 14,
          nodeSpacing: 42,
          rankSpacing: 50,
          htmlLabels: true,
          useMaxWidth: true,
        },
      })

      const id = `mermaid-${Math.random().toString(36).slice(2)}`
      mermaid.render(id, chart)
        .then(({ svg }) => {
          if (!cancelled && ref.current) ref.current.innerHTML = svg
        })
        .catch((e) => {
          if (!cancelled) setError(String(e))
        })
    })

    return () => { cancelled = true }
  }, [chart])

  if (error) {
    return (
      <pre className="text-xs text-red-500 bg-red-50 p-3 rounded overflow-x-auto">
        Flowchart render error: {error}
      </pre>
    )
  }

  return <div ref={ref} className="sg-mermaid" />
}

// ── WorkedExampleCard ────────────────────────────────────────────────────────
// Worked example with a "Regenerate" button that fetches a fresh example for
// just this method section.

interface WorkedExampleCardProps {
  jobId: string
  sectionId: string
  initial: WorkedExampleData
  canRegenerate: boolean
}

export function WorkedExampleCard({ jobId, sectionId, initial, canRegenerate }: WorkedExampleCardProps) {
  const [ex, setEx] = useState<WorkedExampleData>(initial)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [flash, setFlash] = useState(false)

  useEffect(() => { setEx(initial) }, [initial])

  async function regenerate() {
    setLoading(true)
    setError(null)
    try {
      const fresh = await regenerateExample(jobId, sectionId)
      setEx(fresh)
      setFlash(true)
      setTimeout(() => setFlash(false), 700)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not regenerate. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className={`sg-box sg-box--example sg-regen ${flash ? 'sg-regen--flash' : ''}`}>
      <div className="sg-box__titlebar">
        <p className="sg-box__title" style={{ marginBottom: 0 }}>Worked Example</p>
        {canRegenerate && (
          <button className="sg-regen-btn no-print" onClick={regenerate} disabled={loading} title="Generate a different example">
            {loading
              ? <Loader2 className="w-3.5 h-3.5 sg-spin" />
              : <RefreshCw className="w-3.5 h-3.5" />}
            {loading ? 'Regenerating…' : 'Regenerate'}
          </button>
        )}
      </div>

      <div className={loading ? 'sg-regen-fade' : ''}>
        <div style={{ textAlign: 'center', margin: '0.5rem 0 1rem' }}>
          <SmartMath block>{ex.problem}</SmartMath>
        </div>
        <ol>
          {ex.steps.map((step, i) => (
            <li key={i} style={{ marginBottom: '0.3rem' }}><MathText>{step}</MathText></li>
          ))}
        </ol>
        <p style={{ marginTop: '0.75rem', fontSize: '1.05em' }}>
          <strong>Final Answer: </strong>
          <span className="sg-final-answer"><SmartMath>{ex.answer}</SmartMath></span>
        </p>
      </div>

      {error && <p className="sg-regen-error">{error}</p>}
    </section>
  )
}

// ── GradedAnswer ─────────────────────────────────────────────────────────────
// Type an answer → AI grades it → cool correct/incorrect marking → retry or
// reveal the correct answer with an explanation.

type GradeState =
  | { phase: 'idle' }
  | { phase: 'grading' }
  | { phase: 'correct'; feedback: string }
  | { phase: 'incorrect'; feedback: string }
  | { phase: 'revealed'; feedback?: string }

interface GradedAnswerProps {
  jobId: string
  sectionId: string
  problemNumber: string
  answer: string
  explanation: string
  canGrade: boolean
}

function GradedAnswer({ jobId, sectionId, problemNumber, answer, explanation, canGrade }: GradedAnswerProps) {
  const [value, setValue] = useState('')
  const [state, setState] = useState<GradeState>({ phase: 'idle' })
  const [error, setError] = useState<string | null>(null)

  async function check() {
    if (!value.trim()) return
    setState({ phase: 'grading' })
    setError(null)
    try {
      const r = await gradeAnswer(jobId, sectionId, problemNumber, value)
      setState(r.correct ? { phase: 'correct', feedback: r.feedback } : { phase: 'incorrect', feedback: r.feedback })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Grading failed. Try again.')
      setState({ phase: 'idle' })
    }
  }

  function retry() {
    setValue('')
    setState({ phase: 'idle' })
  }

  const showInput = state.phase === 'idle' || state.phase === 'grading'

  return (
    <div className="sg-grade">
      {showInput && (
        <div className="sg-grade-row">
          <input
            className="sg-grade-input"
            placeholder="Type your answer…"
            value={value}
            disabled={!canGrade || state.phase === 'grading'}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') check() }}
          />
          <button
            className="sg-grade-check"
            onClick={check}
            disabled={!canGrade || !value.trim() || state.phase === 'grading'}
          >
            {state.phase === 'grading' ? <Loader2 className="w-4 h-4 sg-spin" /> : <Check className="w-4 h-4" />}
            {state.phase === 'grading' ? 'Checking…' : 'Check answer'}
          </button>
        </div>
      )}

      {!canGrade && showInput && (
        <p className="sg-grade-hint">Submit your attempt on the job page to unlock grading.</p>
      )}

      {state.phase === 'correct' && (
        <div className="sg-verdict sg-verdict--correct">
          <span className="sg-mark sg-mark--correct"><Check className="w-5 h-5" /></span>
          <div>
            <p className="sg-verdict-title">Correct!</p>
            <p className="sg-verdict-text"><MathText>{state.feedback}</MathText></p>
          </div>
        </div>
      )}

      {state.phase === 'incorrect' && (
        <div className="sg-verdict sg-verdict--incorrect">
          <span className="sg-mark sg-mark--incorrect"><X className="w-5 h-5" /></span>
          <div style={{ flex: 1 }}>
            <p className="sg-verdict-title">Not quite</p>
            <p className="sg-verdict-text"><MathText>{state.feedback}</MathText></p>
            <div className="sg-verdict-actions">
              <button className="sg-btn-ghost" onClick={retry}>
                <RotateCcw className="w-3.5 h-3.5" /> Try again
              </button>
              <button className="sg-btn-ghost" onClick={() => setState({ phase: 'revealed', feedback: state.feedback })}>
                <Eye className="w-3.5 h-3.5" /> View correct answer
              </button>
            </div>
          </div>
        </div>
      )}

      {state.phase === 'revealed' && (
        <div className="sg-reveal">
          <p className="sg-reveal-label">Correct answer</p>
          <div className="sg-reveal-answer"><SmartMath block>{answer}</SmartMath></div>
          {explanation && (
            <>
              <p className="sg-reveal-label" style={{ marginTop: '0.6rem' }}>Why</p>
              <p className="sg-verdict-text"><MathText>{explanation}</MathText></p>
            </>
          )}
          <button className="sg-btn-ghost" style={{ marginTop: '0.5rem' }} onClick={retry}>
            <RotateCcw className="w-3.5 h-3.5" /> Try another answer
          </button>
        </div>
      )}

      {error && <p className="sg-regen-error">{error}</p>}
    </div>
  )
}

// ── ProgressiveHints ───────────────────────────────────────────────────────
// "Your Turn" section: problem statement + 3 reveal-on-click hints + grader.

interface ProgressiveHintsProps {
  jobId: string
  sectionId: string
  problemNumber: string
  statement: string
  hints: [string, string, string]
  answer: string
  explanation: string
  canGrade: boolean
}

export function ProgressiveHints({
  jobId, sectionId, problemNumber, statement, hints, answer, explanation, canGrade,
}: ProgressiveHintsProps) {
  const [revealed, setRevealed] = useState(0)
  // Bumping this remounts GradedAnswer, clearing its input/verdict/reveal state.
  const [resetKey, setResetKey] = useState(0)

  function resetProblem() {
    setRevealed(0)
    setResetKey((k) => k + 1)
  }

  return (
    <div className="sg-box sg-box--hint" style={{ marginBottom: '0.5rem' }}>
      <div className="sg-box__titlebar">
        <p className="sg-box__title" style={{ marginBottom: 0 }}>Your Turn — Problem {problemNumber}</p>
        <button className="sg-reset-btn no-print" onClick={resetProblem} title="Clear your answer and hints">
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      <div style={{ marginBottom: '0.75rem', fontSize: '1.05em' }}>
        <SmartMath block>{statement}</SmartMath>
      </div>

      <GradedAnswer
        key={resetKey}
        jobId={jobId}
        sectionId={sectionId}
        problemNumber={problemNumber}
        answer={answer}
        explanation={explanation}
        canGrade={canGrade}
      />

      <div style={{ marginTop: '0.75rem' }}>
        {hints.slice(0, revealed).map((hint, i) => (
          <div key={i} className="gap__answer sg-fade-in" style={{ marginBottom: '0.4rem' }}>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--answer-border)', display: 'block', marginBottom: '0.15rem' }}>
              Hint {i + 1}
            </span>
            <MathText>{hint}</MathText>
          </div>
        ))}

        {revealed < 3 && (
          <button className="sg-hint-btn no-print" onClick={() => setRevealed((r) => r + 1)}>
            {revealed === 0 ? 'Show a hint' : `Show hint ${revealed + 1}`}
          </button>
        )}

        {revealed === 3 && (
          <p style={{ marginTop: '0.5rem', fontSize: '0.85em', color: '#6b7280', fontStyle: 'italic' }}>
            All hints shown — type your answer above to check it.
          </p>
        )}
      </div>
    </div>
  )
}
