import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { CORS, okJSON, errResp, verifyFirebaseToken, callAIText, parseJSONObject } from '../_shared/ai.ts'

interface Grade {
  correct: boolean
  feedback: string
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return errResp('Unauthorized', 401)

  const FIREBASE_PROJECT_ID = Deno.env.get('FIREBASE_PROJECT_ID')
  if (!FIREBASE_PROJECT_ID) return errResp('FIREBASE_PROJECT_ID secret not set', 500)

  let firebaseUid: string
  try {
    firebaseUid = await verifyFirebaseToken(authHeader.replace('Bearer ', ''), FIREBASE_PROJECT_ID)
  } catch (e) {
    return errResp(`Unauthorized: ${e instanceof Error ? e.message : e}`, 401)
  }

  const { jobId, sectionId, problemNumber, userAnswer } = await req.json().catch(() => ({}))
  if (!jobId || !sectionId || problemNumber == null) {
    return errResp('jobId, sectionId, and problemNumber required', 400)
  }
  if (typeof userAnswer !== 'string' || !userAnswer.trim()) {
    return errResp('Please enter an answer.', 400)
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
  )

  // Fetch the job and look up the canonical answer server-side (never trust the client).
  const { data: job, error: fetchErr } = await supabase
    .from('jobs').select('study_guide_data, course, topic').eq('id', jobId).eq('user_id', firebaseUid).single()
  if (fetchErr || !job) return errResp('Job not found', 404)

  const guide = job.study_guide_data as { sections: Array<Record<string, unknown>> } | null
  const section = guide?.sections?.find((s) => s.id === sectionId)
  if (!section) return errResp('Section not found', 404)

  const item = ((section.yourTurn as Array<Record<string, unknown>>) ?? [])
    .find((y) => String(y.problemNumber) === String(problemNumber))
  if (!item) return errResp('Problem not found', 404)

  const statement = item.statement as string
  const correctAnswer = item.answer as string

  try {
    const system = `You are a precise, encouraging math/STEM grader. Decide whether the student's answer is mathematically EQUIVALENT to the correct answer — accept different but equivalent forms (e.g. 1/2 = 0.5, 2x = x+x, factored vs expanded, with or without units when units are not essential). Be lenient about formatting/notation, strict about actual value.
Return ONLY this JSON:
{
  "correct": true | false,
  "feedback": "one or two warm, specific sentences. If correct, affirm briefly. If incorrect, gently point at the type of mistake WITHOUT revealing the correct answer."
}`

    const prompt = `Course: ${job.course} — ${job.topic}
Problem (LaTeX): ${statement}
Correct answer (LaTeX): ${correctAnswer}
Student's submitted answer: ${userAnswer}

Grade it.`

    const raw = await callAIText(system, prompt, 512)
    const grade = parseJSONObject<Grade>(raw)

    return okJSON({
      correct: !!grade.correct,
      feedback: grade.feedback ?? (grade.correct ? 'Correct!' : 'Not quite — give it another try.'),
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[grade-answer]', msg)
    return errResp(msg, 500)
  }
})
