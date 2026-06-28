// Shared helpers for edge functions: CORS, Firebase token verification, and a
// text-only AI call with Anthropic→OpenAI fallback. (process-job keeps its own
// copy because it also handles PDF/image content blocks.)

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

export const okJSON = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { ...CORS, 'Content-Type': 'application/json' } })

export const errResp = (msg: string, status = 500) =>
  new Response(msg, { status, headers: CORS })

// ── Firebase JWT verification ──────────────────────────────

export async function verifyFirebaseToken(token: string, projectId: string): Promise<string> {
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
  if (payload.exp < now)        throw new Error('Token expired')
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

// ── Text-only AI call (Anthropic → OpenAI fallback) ─────────

export async function callAIText(system: string, prompt: string, maxTokens = 4096): Promise<string> {
  const ANTHROPIC_KEY = Deno.env.get('ANTHROPIC_API_KEY')
  const OPENAI_KEY = Deno.env.get('OPENAI_API_KEY')
  if (!ANTHROPIC_KEY && !OPENAI_KEY) throw new Error('No AI API key configured.')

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
          messages: [{ role: 'user', content: prompt }],
        }),
      })
      if (res.ok) {
        const data = await res.json()
        return (data.content[0].text as string).trim()
      }
      anthropicError = `Anthropic API ${res.status}: ${(await res.text()).slice(0, 200)}`
      console.log(`[ai] ${anthropicError}`)
    } catch (e) {
      anthropicError = `Anthropic error: ${e instanceof Error ? e.message : e}`
      console.log(`[ai] ${anthropicError}`)
    }
  }

  if (!OPENAI_KEY) throw new Error(anthropicError ?? 'No valid AI API key available.')
  console.log('[ai] Falling back to OpenAI gpt-4o…')

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${OPENAI_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4o',
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
    }),
  })
  if (!res.ok) throw new Error(`OpenAI API ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return (data.choices[0].message.content as string).trim()
}

export function stripFences(raw: string): string {
  return raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
}

// Extract the first balanced JSON object from a string (defensive parse).
export function parseJSONObject<T>(raw: string): T {
  const cleaned = stripFences(raw)
  try {
    return JSON.parse(cleaned) as T
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T
    }
    throw new Error('Could not parse JSON from AI response: ' + cleaned.slice(0, 200))
  }
}

// Shared Supabase admin client factory.
export function getServiceClient(createClient: (url: string, key: string, opts?: unknown) => unknown) {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
  )
}
