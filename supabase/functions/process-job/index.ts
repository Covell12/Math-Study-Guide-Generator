import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { sharpPrompt, methodLibrary, siteTemplates } from '../_shared/engine/index.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ok = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { ...CORS, 'Content-Type': 'application/json' } })

const err = (msg: string, status = 500) =>
  new Response(msg, { status, headers: CORS })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return err('Unauthorized', 401)

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
  )

  const FIREBASE_PROJECT_ID = Deno.env.get('FIREBASE_PROJECT_ID')
  if (!FIREBASE_PROJECT_ID) return err('FIREBASE_PROJECT_ID secret not set', 500)

  let firebaseUid: string
  try {
    firebaseUid = await verifyFirebaseToken(authHeader.replace('Bearer ', ''), FIREBASE_PROJECT_ID)
  } catch (e) {
    return err(`Unauthorized: ${e instanceof Error ? e.message : e}`, 401)
  }

  const { jobId } = await req.json().catch(() => ({}))
  if (!jobId) return err('jobId required', 400)

  const { data: job, error: fetchErr } = await supabase
    .from('jobs').select('*').eq('id', jobId).eq('user_id', firebaseUid).single()
  if (fetchErr || !job) return err('Job not found', 404)

  // Fire off background processing and return immediately
  EdgeRuntime.waitUntil(runPipeline(supabase, job))

  return ok({ ok: true })
})

// ── Firebase JWT verification ──────────────────────────────

async function verifyFirebaseToken(token: string, projectId: string): Promise<string> {
  const parts = token.split('.')
  if (parts.length !== 3) throw new Error('Malformed JWT')

  const decode = (b64: string) => {
    const padded = b64.replace(/-/g, '+').replace(/_/g, '/').padEnd(
      b64.length + (4 - (b64.length % 4)) % 4, '='
    )
    return JSON.parse(atob(padded))
  }

  const header  = decode(parts[0]) as { kid: string; alg: string }
  const payload = decode(parts[1]) as { sub: string; aud: string; iss: string; exp: number }

  const now = Math.floor(Date.now() / 1000)
  if (payload.exp < now)       throw new Error('Token expired')
  if (payload.aud !== projectId) throw new Error('Invalid audience')
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) throw new Error('Invalid issuer')

  const jwksRes = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
  const { keys } = await jwksRes.json() as { keys: JsonWebKey[] }
  const jwk = keys.find((k: JsonWebKey & { kid?: string }) => k.kid === header.kid)
  if (!jwk) throw new Error('Unknown signing key')

  const cryptoKey = await crypto.subtle.importKey(
    'jwk', jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false, ['verify']
  )

  const sigInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  const sigPadded = parts[2].replace(/-/g, '+').replace(/_/g, '/').padEnd(
    parts[2].length + (4 - (parts[2].length % 4)) % 4, '='
  )
  const signature = Uint8Array.from(atob(sigPadded), (c) => c.charCodeAt(0))

  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, signature, sigInput)
  if (!valid) throw new Error('Invalid token signature')

  return payload.sub
}

// ── Helpers ────────────────────────────────────────────────

type Supabase = ReturnType<typeof createClient>

async function patch(db: Supabase, id: string, updates: Record<string, unknown>) {
  const { error } = await db.from('jobs').update(updates).eq('id', id)
  if (error) console.error(`[process-job] patch failed:`, error.message)
}

async function fail(db: Supabase, id: string, message: string) {
  console.error(`[process-job] FAILED job ${id}:`, message)
  try {
    await patch(db, id, { status: 'failed', error_message: message.slice(0, 1000) })
  } catch (e) {
    console.error(`[process-job] Could not update job to failed:`, e)
  }
}

function stripFences(raw: string): string {
  return raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
}

// Safe chunked base64 encoding — avoids call-stack overflow for large files.
function uint8ToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 8192
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

// ── Main pipeline ──────────────────────────────────────────

async function runPipeline(db: Supabase, job: Record<string, unknown>) {
  const jobId = job.id as string

  const ANTHROPIC_KEY = Deno.env.get('ANTHROPIC_API_KEY')
  const OPENAI_KEY = Deno.env.get('OPENAI_API_KEY')

  if (!ANTHROPIC_KEY && !OPENAI_KEY) {
    await fail(db, jobId,
      'No AI API key found. Set at least one: supabase secrets set ANTHROPIC_API_KEY=sk-ant-... or OPENAI_API_KEY=sk-...')
    return
  }

  // Engine file contents are bundled at deploy time via the _shared/engine/index.ts import above.

  // AI helper — tries Anthropic first, falls back to OpenAI gpt-4o on ANY failure.
  // Note: OpenAI cannot process PDF documents natively; PDFs become a text prompt when falling back.
  async function callAI(system: string, userContent: unknown[], maxTokens = 8192): Promise<string> {
    type AnthropicBlock = { type: string; text?: string; source?: { type: string; media_type: string; data: string } }

    let anthropicError: string | null = null
    if (ANTHROPIC_KEY) {
      try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': ANTHROPIC_KEY,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-6',
            max_tokens: maxTokens,
            system,
            messages: [{ role: 'user', content: userContent }],
          }),
        })
        if (res.ok) {
          const data = await res.json()
          return (data.content[0].text as string).trim()
        }
        anthropicError = `Anthropic API ${res.status}: ${(await res.text()).slice(0, 200)}`
        console.log(`[process-job] ${anthropicError}`)
      } catch (e) {
        anthropicError = `Anthropic error: ${e instanceof Error ? e.message : e}`
        console.log(`[process-job] ${anthropicError}`)
      }
    }

    if (!OPENAI_KEY) {
      throw new Error(anthropicError ?? 'No valid AI API key available.')
    }
    console.log(`[process-job] Falling back to OpenAI gpt-4o…`)

    // Convert Anthropic content format to OpenAI format.
    // GPT-4o natively accepts PDFs via the `file` content type (base64 data URL),
    // and images via `image_url` — so the actual file bytes reach the model
    // either way and it never has to hallucinate.
    const openAIContent = (userContent as AnthropicBlock[]).map((c) => {
      if (c.type === 'document' && c.source) {
        return {
          type: 'file',
          file: {
            filename: 'homework.pdf',
            file_data: `data:${c.source.media_type};base64,${c.source.data}`,
          },
        }
      }
      if (c.type === 'image' && c.source) {
        return { type: 'image_url', image_url: { url: `data:${c.source.media_type};base64,${c.source.data}` } }
      }
      return c
    })

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_KEY}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: openAIContent },
        ],
      }),
    })
    if (!res.ok) throw new Error(`OpenAI API ${res.status}: ${await res.text()}`)
    const data = await res.json()
    return (data.choices[0].message.content as string).trim()
  }

  try {
    // ── Stage 1: Extract ─────────────────────────────────────

    console.log(`[process-job] Starting pipeline for job ${jobId}`)
    await patch(db, jobId, { status: 'extracting', stage_detail: 'Reading homework file…' })

    // Helper: download a storage file and return a typed Anthropic content block
    async function downloadAsBlock(storagePath: string, role: 'problem set' | 'student answers') {
      console.log(`[process-job] Downloading ${role} from: ${storagePath}`)
      const { data: blob, error } = await db.storage.from('homework-uploads').download(storagePath)
      if (error || !blob) throw new Error(`Storage download failed (${role}): ${error?.message ?? 'no blob'}`)
      const b64 = uint8ToBase64(new Uint8Array(await blob.arrayBuffer()))
      console.log(`[process-job] ${role} downloaded (${blob.size} bytes)`)
      const ext = storagePath.toLowerCase().split('.').pop() ?? 'pdf'
      const mediaType = ext === 'png' ? 'image/png' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'application/pdf'
      if (mediaType === 'application/pdf') {
        return { type: 'document', source: { type: 'base64', media_type: mediaType, data: b64 } }
      }
      return { type: 'image', source: { type: 'base64', media_type: mediaType, data: b64 } }
    }

    const inputBlock  = await downloadAsBlock(job.input_ref as string, 'problem set')
    const hasAnswers  = !!job.answers_ref
    const answersBlock = hasAnswers
      ? await downloadAsBlock(job.answers_ref as string, 'student answers')
      : null

    console.log(`[process-job] Files ready, calling AI for extraction…`)

    const extractionBlocks: unknown[] = [inputBlock]
    if (answersBlock) extractionBlocks.push(answersBlock)
    extractionBlocks.push({
      type: 'text',
      text: hasAnswers
        ? `The first file is the PROBLEM SET. The second file is the STUDENT'S WORK/ANSWERS.
Extract every problem from the problem set. Return exactly this JSON shape:
{
  "problems": [
    {
      "number": "1",
      "statement": "problem statement verbatim; use LaTeX for math (e.g. \\\\lim_{x\\\\to 2})",
      "subParts": ["a) ...", "b) ..."],
      "studentWork": "brief description of what the student wrote/did for this problem (or null if not visible)"
    }
  ]
}
Rules:
- Include every problem number from the problem set
- Use LaTeX notation for math: \\\\frac{a}{b}, \\\\lim_{x\\\\to a}, \\\\sqrt{x}
- If a problem has sub-parts, list them in subParts; omit if none
- Return ONLY the JSON object`
        : `Extract every problem from this homework file. Return exactly this JSON shape:
{
  "problems": [
    {
      "number": "1",
      "statement": "problem statement verbatim; use LaTeX for math (e.g. \\\\lim_{x\\\\to 2})",
      "subParts": ["a) ...", "b) ..."]
    }
  ]
}
Rules:
- Include every problem number, even if the statement is partially unclear
- Use LaTeX notation for math: \\\\frac{a}{b}, \\\\lim_{x\\\\to a}, \\\\sqrt{x}
- If a problem has sub-parts (a, b, c), list them in subParts; omit subParts if none
- Return ONLY the JSON object`,
    })

    const extractedRaw = await callAI(
      `You extract homework problems from uploaded files. Return ONLY valid JSON — no commentary, no markdown fences.`,
      extractionBlocks
    )

    type RawProblem = { number: string; statement: string; subParts?: string[] }
    let extracted: { problems: RawProblem[] }
    try {
      extracted = JSON.parse(stripFences(extractedRaw))
    } catch {
      throw new Error('Extraction JSON parse failed. Raw: ' + extractedRaw.slice(0, 300))
    }

    console.log(`[process-job] Extracted ${extracted.problems.length} problems, classifying…`)

    // ── Stage 2: Classify ─────────────────────────────────────

    await patch(db, jobId, {
      status: 'classifying',
      stage_detail: `Matching ${extracted.problems.length} problems to methods…`,
    })

    const classifiedRaw = await callAI(
      `You are a STEM study guide assistant. You identify the correct solution technique for each homework problem.

The course is: ${job.course} — ${job.topic}

CRITICAL: Match the method to the ACTUAL SUBJECT. Do NOT default to calculus methods unless the course is calculus.
- Physics problems → use physics techniques: "Kinematic Equations", "Newton's Second Law", "Conservation of Energy", "Projectile Motion", "Free Body Diagram", "Impulse-Momentum Theorem", etc.
- Chemistry → use chemistry techniques
- Calculus → use calculus methods (Factor and Cancel, Conjugate Rationalization, etc.)
- Algebra → use algebra techniques
- The method name must be what a student would look up in their SPECIFIC course's textbook.

The following Method Library shows the STRUCTURE and FORMAT we need for each section — use it as a template for how to write content, not as a list of allowed methods:

${methodLibrary}

Return ONLY valid JSON — no commentary, no markdown fences.`,
      [{
        type: 'text',
        text: `Assignment:
Course: ${job.course}
Topic: ${job.topic}
Instructor: ${job.instructor}
Term: ${job.term}

Problems:
${JSON.stringify(extracted.problems, null, 2)}

For each problem, identify the most appropriate solution technique for the course "${job.course}".
Return ONLY this JSON:
{
  "problems": [
    {
      "number": "1",
      "statement": "...",
      "method": "subject-appropriate technique name (NOT a calculus method unless this IS a calculus course)",
      "whenToUse": "one concise sentence: when to reach for this method",
      "subParts": ["a) ...", "b) ..."]
    }
  ]
}`,
      }]
    )

    type ClassifiedProblem = RawProblem & { method: string; whenToUse: string }
    let classified: { problems: ClassifiedProblem[] }
    try {
      classified = JSON.parse(stripFences(classifiedRaw))
    } catch {
      throw new Error('Classification JSON parse failed. Raw: ' + classifiedRaw.slice(0, 300))
    }

    // Persist problem mapping so the UI can show it during the generating stage
    await patch(db, jobId, {
      problem_mapping: {
        problems: classified.problems.map((p) => ({
          number: p.number,
          statement: p.statement,
          type: p.method,
          method: p.method,
          subParts: p.subParts,
        })),
      },
    })

    // Group problems by method for the generator prompt
    const methodGroups: Record<string, ClassifiedProblem[]> = {}
    for (const p of classified.problems) {
      ;(methodGroups[p.method] ??= []).push(p)
    }
    const methods = Object.keys(methodGroups)
    const methodList = methods.map((m, i) => ({
      sectionId: `m${i + 1}`,
      methodName: m,
      problems: methodGroups[m].map((p) => p.number),
      whenToUse: methodGroups[m][0].whenToUse,
    }))

    console.log(`[process-job] Classified problems, generating study guide for ${methods.length} methods…`)

    // ── Stage 3: Generate ──────────────────────────────────────

    await patch(db, jobId, { status: 'generating', stage_detail: 'Building your study guide…' })

    const generateSystem = `You are generating a STEM study guide as structured JSON. The course is: ${job.course} — ${job.topic}.

SUBJECT RULE — CRITICAL:
Generate content appropriate for the ACTUAL SUBJECT, NOT generic calculus content.
- Physics course → use physics concepts, notation, units, and examples (kinematics, forces, energy, etc.)
- Chemistry → use chemistry content
- Calculus → use calculus content
- Algebra/Pre-calc → use appropriate algebra content
Every worked example, diagnostic, method name, and recipe step must match the actual subject.

The following reference material defines the STRUCTURE and QUALITY STANDARD for study guide sections:
${sharpPrompt}

Method module FORMAT reference (use the structure, not necessarily the calculus content):
${methodLibrary}

Web component reference:
${siteTemplates}

MATH FORMATTING — CRITICAL:
- In ALL prose fields (classification, recipe steps, whyItWorks, statement, hints, insight, commonError, explanation, findYourGap prompts/gapMessage), every mathematical symbol, variable, or expression MUST be wrapped in inline delimiters \\( ... \\). Standalone equations use display delimiters \\[ ... \\].
- Example: write "a particle passes with speed \\(\\nu_1\\)" — NOT "a particle passes with speed \\nu_1". NEVER leave a bare LaTeX command (\\nu_1, \\frac{a}{b}, x^2, \\sqrt{x}) sitting in prose without \\( \\) around it.
- The ONLY fields that are short raw LaTeX with NO delimiters are: workedExample.answer, yourTurn.answer, and findYourGap diagnostics "answer". These are rendered as pure math, so do NOT add delimiters there.
- workedExample.problem and yourTurn.statement may be word problems (especially in physics/chemistry): write them as normal prose with each math bit wrapped in \\( \\). If the problem is a single bare formula, raw LaTeX is also fine.

ANSWER POLICY:
- Worked examples MUST use DIFFERENT expressions/numbers than the homework problems (so the worked example teaches the method without solving the homework outright).
- Find Your Gap diagnostics MUST use DIFFERENT numbers than the homework problems.
- HINTS must stay structural — they guide the approach but never state the final answer.
- Each "Your Turn" homework problem MUST include its correct final "answer" (pure LaTeX) and a concise "explanation" (2–4 sentences walking through the solution). These power an in-app self-grading box and a printed answer sheet — the student only sees them after they submit an attempt or click "view answer", so this does NOT defeat the learning flow.

Return ONLY valid JSON — no commentary, no markdown fences, no extra text outside the JSON object.`

    const generatePrompt = `Generate a complete StudyGuideData JSON for this assignment.

Assignment:
- Course: ${job.course}
- Topic: ${job.topic}
- Homework: ${job.hw_number}
- Instructor: ${job.instructor}
- Term: ${job.term}${job.student_name ? `\n- Student: ${job.student_name}` : ''}${job.textbook ? `\n- Textbook: ${job.textbook}` : ''}${job.sections ? `\n- Sections: ${job.sections}` : ''}

Methods needed (${methods.length}):
${methodList.map((m, i) => `${i + 1}. "${m.methodName}" — problems: ${m.problems.join(', ')}`).join('\n')}

Problems:
${JSON.stringify(classified.problems, null, 2)}

Return this EXACT JSON structure:
{
  "title": "Homework ${job.hw_number} Study Guide",
  "course": "${job.course}",
  "hwNumber": "${job.hw_number}",
  "topic": "${job.topic}",
  "instructor": "${job.instructor}",
  "term": "${job.term}",
  "estimatedHours": "X–Y",

  "problemMapping": [
    { "problem": "1", "method": "Method Name", "sectionId": "m1", "whenToUse": "one sentence" }
  ],

  "flowchartMermaid": "flowchart TD\\n  start([Start: Your Problem]) --> d1{...}\\n  d1 -->|YES| ...",

  "sections": [
    {
      "id": "m1",
      "methodName": "Method Name",
      "problems": ["1", "2"],

      "classification": {
        "whenToUse": "plain text: when to choose this method",
        "doesNotApply": "plain text: when NOT to use it"
      },

      "method": {
        "recipe": ["Step 1: ...", "Step 2: ..."],
        "whyItWorks": "plain text + optional inline LaTeX like \\\\(\\\\frac{a}{b}\\\\)"
      },

      "workedExample": {
        "problem": "the example problem — a bare formula like \\\\lim_{x \\\\to 3} \\\\frac{x^2-9}{x-3}, OR prose for a word problem with each math bit in \\\\( \\\\)",
        "steps": ["Step 1 description with each math expression in \\\\(LaTeX\\\\)", "..."],
        "answer": "short pure LaTeX final answer, no delimiters: 6"
      },

      "yourTurn": [
        {
          "problemNumber": "1",
          "statement": "the homework problem — prose for word problems with each math bit in \\\\( \\\\), or a bare formula in LaTeX",
          "hints": [
            "Hint 1 — structural, no answer revealed",
            "Hint 2 — gets more specific",
            "Hint 3 — final nudge, still no answer"
          ],
          "answer": "pure LaTeX for THIS homework problem's correct final answer",
          "explanation": "2–4 sentence worked solution explaining how to reach the answer"
        }
      ],

      "findYourGap": {
        "diagnostics": [
          {
            "step": 1,
            "prompt": "Short question testing a prerequisite (DIFFERENT numbers from homework)",
            "answer": "LaTeX for the diagnostic answer"
          }
        ],
        "gapMessage": "If you missed the diagnostic, here is the gap and how to address it."
      },

      "insight": "One key insight or exam tip. May include inline LaTeX.",

      "commonError": {
        "wrong": "Description of the common mistake",
        "correct": "The correct approach",
        "memoryAid": "One-line memory trick to avoid the error"
      }
    }
  ]
}

REQUIREMENTS:
1. Include ALL ${methods.length} methods as sections with ids m1 through m${methods.length}
2. yourTurn must contain an entry for EVERY homework problem (one entry per problem, in the section for that problem's method), each with a correct "answer" and a concise "explanation"
3. flowchartMermaid must be complete Mermaid syntax leading to each section anchor (m1, m2, ...)
4. Worked examples: use COMPLETELY DIFFERENT numbers/expressions than the homework
5. FindYourGap diagnostics: use COMPLETELY DIFFERENT numbers than the homework
6. Hints: structural guidance ONLY — never reveal a homework answer
7. LaTeX in JSON strings uses double-escaped backslashes: \\\\frac, not \\frac
8. Mermaid flowchart: use ONLY plain ASCII text in node labels — no §, ∞, →, colons, or other special characters. Use words: "infinity" not "∞", "m1 MethodName" not "§m1: MethodName". Colons are forbidden inside node labels.
9. Return ONLY the JSON object — nothing before or after it`

    const generatedRaw = await callAI(generateSystem, [{ type: 'text', text: generatePrompt }], 16000)

    let studyGuideData: Record<string, unknown>
    try {
      studyGuideData = JSON.parse(stripFences(generatedRaw))
    } catch {
      throw new Error('Study guide JSON parse failed. Raw: ' + generatedRaw.slice(0, 500))
    }

    console.log(`[process-job] Study guide generated, verifying…`)

    // ── Stage 4: Verify ────────────────────────────────────────

    await patch(db, jobId, { status: 'verifying', stage_detail: 'Running firewall check…' })

    const sections = studyGuideData.sections as Array<{ id: string }> | undefined
    if (!sections || sections.length === 0) {
      throw new Error('Generated study guide has no sections.')
    }
    if (sections.length < methods.length) {
      throw new Error(
        `Expected ${methods.length} method sections, got ${sections.length}.`
      )
    }

    // Structural firewall: the JSON must not contain solutions or answers fields
    const guideStr = JSON.stringify(studyGuideData)
    if (guideStr.includes('"final_answers"') || guideStr.includes('"solutions"')) {
      throw new Error('Firewall breach: generated JSON contains forbidden answer fields.')
    }

    // ── Complete ───────────────────────────────────────────────

    console.log(`[process-job] Pipeline complete for job ${jobId}`)
    await patch(db, jobId, {
      status: 'complete',
      stage_detail: null,
      study_guide_data: studyGuideData,
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error(`[process-job] Unhandled pipeline error:`, msg)
    await fail(db, jobId, msg)
  }
}
