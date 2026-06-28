import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { CORS, okJSON, errResp, verifyFirebaseToken, callAIText, parseJSONObject } from '../_shared/ai.ts'

interface WorkedExample {
  problem: string
  steps: string[]
  answer: string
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

  const { jobId, sectionId } = await req.json().catch(() => ({}))
  if (!jobId || !sectionId) return errResp('jobId and sectionId required', 400)

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
  )

  const { data: job, error: fetchErr } = await supabase
    .from('jobs').select('*').eq('id', jobId).eq('user_id', firebaseUid).single()
  if (fetchErr || !job) return errResp('Job not found', 404)

  const guide = job.study_guide_data as { sections: Array<Record<string, unknown>> } | null
  if (!guide?.sections) return errResp('Study guide not ready', 400)

  const idx = guide.sections.findIndex((s) => s.id === sectionId)
  if (idx < 0) return errResp('Section not found', 404)

  const section = guide.sections[idx]
  const methodName = section.methodName as string
  const prev = section.workedExample as WorkedExample
  const homeworkStatements = ((section.yourTurn as Array<{ statement: string }>) ?? [])
    .map((y) => y.statement)

  try {
    const system = `You write a single fresh worked example for a STEM study guide section.
Course: ${job.course} — ${job.topic}. Method: "${methodName}".

RULES:
- The worked example must demonstrate the "${methodName}" method for THIS subject (not generic calculus unless the course is calculus).
- Use DIFFERENT numbers/expressions from the student's homework problems AND from the previous example (so it teaches without solving their homework).
- MATH FORMATTING: in "steps", wrap EVERY math symbol/expression in inline delimiters \\(...\\). Never leave a bare LaTeX command (\\nu_1, \\frac{a}{b}, x^2) in prose without \\( \\) around it.
- "problem" may be a bare formula in LaTeX, OR (for word problems) prose with each math bit wrapped in \\( \\).
- "answer" is a SHORT pure LaTeX expression with NO delimiters.
- LaTeX backslashes in JSON use a single backslash after parsing (e.g. "\\\\frac" in the JSON string).
Return ONLY this JSON object, nothing else:
{
  "problem": "pure LaTeX problem statement, no outer delimiters",
  "steps": ["Step 1 ... with optional \\\\(LaTeX\\\\)", "Step 2 ..."],
  "answer": "pure LaTeX final answer"
}`

    const prompt = `Method: ${methodName}
Previous example problem (make the new one DIFFERENT): ${prev?.problem ?? '(none)'}
Student's homework problems to AVOID duplicating: ${JSON.stringify(homeworkStatements)}

Generate one new worked example for "${methodName}".`

    const raw = await callAIText(system, prompt, 2048)
    const fresh = parseJSONObject<WorkedExample>(raw)

    if (!fresh.problem || !Array.isArray(fresh.steps) || !fresh.answer) {
      return errResp('AI returned an incomplete example. Please try again.', 502)
    }

    // Splice the new example into the guide and persist.
    guide.sections[idx] = { ...section, workedExample: fresh }
    const { error: updErr } = await supabase
      .from('jobs').update({ study_guide_data: guide }).eq('id', jobId).eq('user_id', firebaseUid)
    if (updErr) return errResp(`Failed to save: ${updErr.message}`, 500)

    return okJSON({ ok: true, workedExample: fresh })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('[regenerate-example]', msg)
    return errResp(msg, 500)
  }
})
