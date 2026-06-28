import { createClient } from '@supabase/supabase-js'
import type { Job, StudyGuideData } from './types'
import { getCurrentUser, getFirebaseToken } from './firebase'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '')

const DEV_PREVIEW = import.meta.env.VITE_DEV_PREVIEW === 'true'

// ── Job helpers ─────────────────────────────────────────────────────────────

export async function createJob(
  jobId: string,
  params: Record<string, string>,
  inputRef: string,
  inputFilename: string,
  answersRef?: string,
) {
  const fbUser = DEV_PREVIEW ? { uid: 'dev' } : getCurrentUser()
  if (!fbUser) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('jobs')
    .insert({
      id: jobId,
      user_id: fbUser.uid,
      status: 'pending',
      input_ref: inputRef,
      input_filename: inputFilename,
      answers_ref: answersRef ?? null,
      attempt_submitted: !!answersRef,
      ...params,
    })
    .select()
    .single()

  if (error) throw error
  return data as Job
}

export async function getJob(jobId: string): Promise<Job> {
  // DEV PREVIEW: return a rich mock so the guide page can be previewed locally
  if (DEV_PREVIEW) {
    const stored = sessionStorage.getItem('__MOCK_JOB__')
    if (stored) {
      const mock = JSON.parse(stored) as Job
      if (mock.id === jobId) return mock
    }
    // Seed the mock on first access
    const fresh: Job = { ...MOCK_JOB, id: jobId }
    sessionStorage.setItem('__MOCK_JOB__', JSON.stringify(fresh))
    return fresh
  }

  const fbUser = getCurrentUser()
  if (!fbUser) throw new Error('Not authenticated')
  const { data, error } = await supabase
    .from('jobs').select('*').eq('id', jobId).eq('user_id', fbUser.uid).single()

  if (error) throw error
  return data as Job
}

export async function listJobs() {
  const fbUser = DEV_PREVIEW ? { uid: 'dev' } : getCurrentUser()
  if (!fbUser) throw new Error('Not authenticated')
  const { data, error } = await supabase
    .from('jobs').select('*').eq('user_id', fbUser.uid).order('created_at', { ascending: false }).limit(50)
  if (error) throw error
  return data as Job[]
}

export async function deleteJob(jobId: string): Promise<void> {
  const fbUser = getCurrentUser()
  if (!fbUser) throw new Error('Not authenticated')
  const { error } = await supabase
    .from('jobs').delete().eq('id', jobId).eq('user_id', fbUser.uid)
  if (error) throw error
}

export async function submitAttempt(jobId: string, isOverride = false): Promise<Job> {
  if (DEV_PREVIEW) {
    const stored = sessionStorage.getItem('__MOCK_JOB__')
    if (stored) {
      const mock = JSON.parse(stored) as Job
      if (mock.id === jobId) {
        const updated: Job = {
          ...mock,
          attempt_submitted: true,
          attempt_override: isOverride,
          attempt_submitted_at: new Date().toISOString(),
        }
        sessionStorage.setItem('__MOCK_JOB__', JSON.stringify(updated))
        return updated
      }
    }
  }

  const { data, error } = await supabase
    .from('jobs')
    .update({ attempt_submitted: true, attempt_override: isOverride, attempt_submitted_at: new Date().toISOString() })
    .eq('id', jobId)
    .select()
    .single()

  if (error) throw error
  return data as Job
}

// ── Storage helpers ──────────────────────────────────────────────────────────

export async function uploadJobFile(jobId: string, file: File, slot: 'input' | 'answers'): Promise<string> {
  const fbUser = getCurrentUser()
  if (!fbUser) throw new Error('Not authenticated')

  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'pdf'
  const path = `${fbUser.uid}/${jobId}/${slot}.${ext}`
  const { error } = await supabase.storage
    .from('homework-uploads')
    .upload(path, file, { contentType: file.type || 'application/pdf', upsert: false })

  if (error) throw error
  return path
}

// Legacy alias
export async function uploadHomeworkPDF(jobId: string, file: File): Promise<string> {
  return uploadJobFile(jobId, file, 'input')
}

// ── Realtime ─────────────────────────────────────────────────────────────────

export function subscribeToJob(jobId: string, onUpdate: (job: Job) => void) {
  if (DEV_PREVIEW) {
    const stored = sessionStorage.getItem('__MOCK_JOB__')
    if (stored && (JSON.parse(stored) as Job).id === jobId) return () => {}
  }

  const channel = supabase
    .channel(`job:${jobId}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'jobs', filter: `id=eq.${jobId}` },
      (payload) => onUpdate(payload.new as Job))
    .subscribe()

  return () => { supabase.removeChannel(channel) }
}

// ── Edge function callers ─────────────────────────────────────────────────────

export async function startProcessing(jobId: string) {
  if (DEV_PREVIEW) {
    console.log('[DEV_PREVIEW] Skipping startProcessing — mock job is already complete.')
    return { ok: true }
  }

  const token = await getFirebaseToken()

  const res = await fetch(`${supabaseUrl}/functions/v1/process-job`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ jobId }),
  })

  if (!res.ok) throw new Error(`Failed to start processing: ${await res.text()}`)
  return res.json()
}

async function callFunction<T>(name: string, body: unknown): Promise<T> {
  const token = await getFirebaseToken()
  const res = await fetch(`${supabaseUrl}/functions/v1/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json() as Promise<T>
}

export interface WorkedExample {
  problem: string
  steps: string[]
  answer: string
}

export async function regenerateExample(
  jobId: string,
  sectionId: string,
): Promise<WorkedExample> {
  if (DEV_PREVIEW) {
    await new Promise((r) => setTimeout(r, 900))
    return {
      problem: '\\lim_{x \\to 7} \\dfrac{x^2 - 49}{x - 7}',
      steps: [
        'Direct sub gives \\(\\dfrac{0}{0}\\) — factor.',
        'Numerator: \\(x^2-49=(x-7)(x+7)\\).',
        'Cancel \\((x-7)\\): result is \\(x+7\\).',
        'Substitute \\(x=7\\): \\(7+7=14\\).',
      ],
      answer: '14',
    }
  }
  const { workedExample } = await callFunction<{ workedExample: WorkedExample }>(
    'regenerate-example', { jobId, sectionId },
  )
  return workedExample
}

export interface GradeResult {
  correct: boolean
  feedback: string
}

export async function gradeAnswer(
  jobId: string,
  sectionId: string,
  problemNumber: string,
  userAnswer: string,
): Promise<GradeResult> {
  if (DEV_PREVIEW) {
    await new Promise((r) => setTimeout(r, 700))
    const ok = /^\s*(4|four)\s*$/i.test(userAnswer)
    return ok
      ? { correct: true, feedback: 'Nice — that\'s exactly right.' }
      : { correct: false, feedback: 'Not quite. Check whether you cancelled the right factor before substituting.' }
  }
  return callFunction<GradeResult>('grade-answer', { jobId, sectionId, problemNumber, userAnswer })
}

// ── DEV PREVIEW mock data ─────────────────────────────────────────────────────
// This mock is returned by getJob() when VITE_DEV_PREVIEW=true.
// It lets you preview the full UI — including the study guide page — without
// a real Supabase project or Anthropic API key.

const MOCK_STUDY_GUIDE: StudyGuideData = {
  title: 'Homework 3 Study Guide',
  course: 'AP Calculus AB',
  hwNumber: '3',
  topic: 'Limits & Continuity',
  instructor: 'Mrs. Ramirez',
  term: 'Fall 2026',
  estimatedHours: '2–3',

  problemMapping: [
    { problem: '1', method: 'Factor and Cancel',        sectionId: 'm1', whenToUse: '0/0 with polynomial over polynomial' },
    { problem: '2', method: 'Factor and Cancel',        sectionId: 'm1', whenToUse: '0/0 with polynomial over polynomial' },
    { problem: '3', method: 'Rationalize by Conjugate', sectionId: 'm2', whenToUse: '0/0 with a square root present' },
  ],

  flowchartMermaid: `flowchart TD
  start[Your Limit Problem] --> d1{Direct sub gives finite value?}
  d1 -->|YES| done[Done via Direct Substitution]
  d1 -->|NO| d2{Result is 0 over 0?}
  d2 -->|NO| inf[Limit is Infinity or DNE]
  d2 -->|YES| d3{Contains a square root?}
  d3 -->|YES| m2[m2 Rationalize by Conjugate]
  d3 -->|NO| m1[m1 Factor and Cancel]`,

  sections: [
    {
      id: 'm1',
      methodName: 'Factor and Cancel',
      problems: ['1', '2'],

      classification: {
        whenToUse: 'Use Factor and Cancel when: (1) direct substitution gives 0/0, and (2) the numerator and denominator are both polynomials. The shared factor (x − a) that causes the 0/0 can be cancelled before substituting.',
        doesNotApply: 'Does NOT apply when the expression contains a square root (use Conjugate), when x → ∞ (use Limits at Infinity), or when the result is not 0/0 (limits may be ∞ or DNE).',
      },

      method: {
        recipe: [
          'Try direct substitution. If you get a real number, you\'re done.',
          'If you get 0/0, factor the numerator completely.',
          'Factor the denominator completely.',
          'Cancel the common factor (x − a) that is causing the 0/0.',
          'Substitute again — you should now get a real number.',
        ],
        whyItWorks: 'When x approaches a but never equals a, the factor \\((x-a)\\) is non-zero, so cancelling it is a legal operation. It reveals the true limiting value hidden behind the apparent 0/0.',
      },

      workedExample: {
        problem: '\\lim_{x \\to -3} \\dfrac{x^2 - 9}{x + 3}',
        steps: [
          'Direct sub: \\(\\dfrac{(-3)^2-9}{-3+3} = \\dfrac{0}{0}\\) — indeterminate. Factor.',
          'Factor the numerator: \\(x^2 - 9 = (x-3)(x+3)\\)',
          'Rewrite: \\(\\dfrac{(x-3)(x+3)}{x+3}\\)',
          'Cancel \\((x+3)\\) — valid since \\(x\\neq -3\\): result is \\(x - 3\\)',
          'Substitute \\(x = -3\\): \\(-3 - 3 = \\boxed{-6}\\)',
        ],
        answer: '-6',
      },

      yourTurn: [
        {
          problemNumber: '1',
          statement: '\\lim_{x \\to 2} \\dfrac{x^2 - 4}{x - 2}',
          hints: [
            'Try x = 2. Do you get 0/0? That tells you factoring is the right move.',
            'Factor the numerator. Hint: \\(x^2 - 4\\) is a difference of squares.',
            'After factoring, look for the factor (x − 2) in the numerator to cancel with the denominator, then substitute.',
          ],
          answer: '4',
          explanation: 'Direct substitution gives 0/0. Factor the numerator as \\((x-2)(x+2)\\), cancel \\((x-2)\\), leaving \\(x+2\\). Substituting \\(x=2\\) gives \\(2+2=4\\).',
        },
        {
          problemNumber: '2',
          statement: '\\lim_{x \\to 5} \\dfrac{x^2 - 7x + 10}{x - 5}',
          hints: [
            'Substitute x = 5. If you get 0/0, move on to factoring.',
            'Factor \\(x^2 - 7x + 10\\). You need two numbers that multiply to 10 and add to −7.',
            'Cancel the matching factor, then substitute x = 5 into what remains.',
          ],
          answer: '3',
          explanation: 'Substitution gives 0/0. Factor the numerator as \\((x-5)(x-2)\\), cancel \\((x-5)\\), leaving \\(x-2\\). Substituting \\(x=5\\) gives \\(5-2=3\\).',
        },
      ],

      findYourGap: {
        diagnostics: [
          { step: 1, prompt: 'Factor: \\(x^2 - 25\\)', answer: '(x-5)(x+5)' },
          { step: 2, prompt: 'Factor: \\(x^2 - 2x - 15\\)', answer: '(x-5)(x+3)' },
        ],
        gapMessage: 'If you missed these, review factoring quadratics and the difference-of-squares pattern before tackling limits — both show up constantly.',
      },

      insight: 'The 0/0 form is "indeterminate," not "zero" or "undefined." It simply means do more work. After you cancel the problem factor, the answer is always a clean real number. This method extends to any rational function that gives 0/0.',

      commonError: {
        wrong: 'Cancelling individual terms: \\(\\dfrac{x^2 - 4}{x-2} = \\dfrac{x^2}{x}\\) — this is wrong; you can only cancel factors, not additive terms.',
        correct: 'Factor first so the numerator becomes \\((x-2)(x+2)\\), then cancel the entire factor \\((x-2)\\).',
        memoryAid: 'Cancel FACTORS, not TERMS. Factor completely first, then cross out.',
      },
    },

    {
      id: 'm2',
      methodName: 'Rationalize by Conjugate',
      problems: ['3'],

      classification: {
        whenToUse: 'Use when: (1) direct substitution gives 0/0, and (2) a square root appears in the numerator or denominator. The conjugate trick removes the radical so you can factor and cancel.',
        doesNotApply: 'Does NOT apply to pure polynomial fractions (use Factor and Cancel). Does not directly work for cube roots or higher-order radicals.',
      },

      method: {
        recipe: [
          'Identify the term containing the radical.',
          'Multiply numerator AND denominator by the conjugate (same expression, flipped sign on the radical term).',
          'Expand using difference of squares: \\((\\sqrt{A}-B)(\\sqrt{A}+B) = A - B^2\\).',
          'The radical disappears — simplify the result.',
          'Cancel the remaining \\((x-a)\\) factor, then substitute.',
        ],
        whyItWorks: 'The conjugate identity \\((a-b)(a+b) = a^2-b^2\\) squares the radical away. You\'re multiplying by \\(1\\) (conjugate/conjugate), so the value is unchanged — only the form changes.',
      },

      workedExample: {
        problem: '\\lim_{x \\to 9} \\dfrac{\\sqrt{x} - 3}{x - 9}',
        steps: [
          'Direct sub: \\(\\dfrac{\\sqrt{9}-3}{9-9} = \\dfrac{0}{0}\\) — indeterminate.',
          'Multiply by \\(\\dfrac{\\sqrt{x}+3}{\\sqrt{x}+3}\\).',
          'Numerator: \\((\\sqrt{x}-3)(\\sqrt{x}+3) = x - 9\\)',
          'Denominator: \\((x-9)(\\sqrt{x}+3)\\)',
          'Cancel \\((x-9)\\): result is \\(\\dfrac{1}{\\sqrt{x}+3}\\)',
          'Substitute \\(x=9\\): \\(\\dfrac{1}{\\sqrt{9}+3} = \\dfrac{1}{6} = \\boxed{\\tfrac{1}{6}}\\)',
        ],
        answer: '\\dfrac{1}{6}',
      },

      yourTurn: [
        {
          problemNumber: '3',
          statement: '\\lim_{x \\to 4} \\dfrac{\\sqrt{x} - 2}{x - 4}',
          hints: [
            'Substitute x = 4. You should get 0/0. The radical \\(\\sqrt{x}\\) signals conjugate rationalization.',
            'Multiply top and bottom by \\((\\sqrt{x} + 2)\\). Expand the numerator using difference of squares.',
            'The numerator becomes \\(x - 4\\). Cancel it with the denominator, then substitute x = 4 into what remains.',
          ],
          answer: '\\dfrac{1}{4}',
          explanation: 'Substitution gives 0/0. Multiply by the conjugate \\(\\frac{\\sqrt{x}+2}{\\sqrt{x}+2}\\); the numerator becomes \\(x-4\\), which cancels the denominator, leaving \\(\\frac{1}{\\sqrt{x}+2}\\). Substituting \\(x=4\\) gives \\(\\frac{1}{2+2}=\\frac{1}{4}\\).',
        },
      ],

      findYourGap: {
        diagnostics: [
          { step: 1, prompt: 'Expand: \\((\\sqrt{x} - 7)(\\sqrt{x} + 7)\\)', answer: 'x - 49' },
          { step: 2, prompt: 'Simplify: \\(\\dfrac{x - 36}{(x-36)(\\sqrt{x}+6)}\\)', answer: '\\dfrac{1}{\\sqrt{x}+6}' },
        ],
        gapMessage: 'If you missed these, review the difference-of-squares identity \\((a-b)(a+b)=a^2-b^2\\) and practice simplifying rational expressions before attempting conjugate rationalization.',
      },

      insight: 'The conjugate is always paired — write it as a fraction \\(\\frac{conjugate}{conjugate}\\) so you remember you\'re multiplying by 1. After rationalizing, you always get a polynomial factor in the numerator that cancels with the denominator.',

      commonError: {
        wrong: 'Multiplying only the numerator by the conjugate — this changes the value of the expression, not just its form.',
        correct: 'Multiply both numerator AND denominator by \\((\\sqrt{x}+a)\\). This is equivalent to multiplying by 1.',
        memoryAid: 'Conjugate = fraction. Always write \\(\\cdot \\dfrac{\\sqrt{x}+a}{\\sqrt{x}+a}\\) to remind yourself it\'s a fraction.',
      },
    },
  ],
}

const MOCK_JOB: Job = {
  id: 'mock-job',
  user_id: 'dev',
  status: 'complete',
  stage_detail: null,
  hw_number: '3',
  course: 'AP Calculus AB',
  topic: 'Limits & Continuity',
  instructor: 'Mrs. Ramirez',
  term: 'Fall 2026',
  student_name: null,
  textbook: null,
  sections: null,
  input_ref: null,
  input_filename: 'hw3_limits.pdf',
  problem_mapping: {
    problems: [
      { number: '1', statement: 'lim_{x→2} (x²-4)/(x-2)', type: 'Factor and Cancel', method: 'Factor and Cancel' },
      { number: '2', statement: 'lim_{x→5} (x²-7x+10)/(x-5)', type: 'Factor and Cancel', method: 'Factor and Cancel' },
      { number: '3', statement: 'lim_{x→4} (√x - 2)/(x-4)', type: 'Rationalize by Conjugate', method: 'Rationalize by Conjugate' },
    ],
  },
  study_guide_data: MOCK_STUDY_GUIDE,
  solutions_ref: null,
  answers_ref: null,
  attempt_submitted: true,
  attempt_override: true,
  attempt_submitted_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  error_message: null,
}
