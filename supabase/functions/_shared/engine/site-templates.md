# Site Templates

Web-component analog of `latex-templates.md` for the **Math Study Guide site**. Same three artifacts, same seven box types, same palette, same Answer Firewall — re-expressed for a browser target (HTML/CSS + React + KaTeX) instead of the pdflatex pipeline.

L1 derivation from the `latex-templates.md` seed. Where the source is target-agnostic (box semantics, palette, firewall intent) it carries over unchanged. Where it was coupled to the PDF target (`tcolorbox`, TikZ, `amsmath`, `pdflatex`) it is replaced by the web equivalent (CSS components, Mermaid, KaTeX, a build step). Deltas from the LaTeX original are flagged inline as **[delta]**.

## Table of Contents

1. [Design Tokens](#design-tokens)
2. [Math Rendering (KaTeX)](#math-rendering-katex)
3. [Box Components](#box-components)
4. [Study Guide Template](#study-guide-template)
5. [Solutions Manual Template](#solutions-manual-template)
6. [Answer Sheet Template](#answer-sheet-template)
7. [Flowchart Template (Mermaid)](#flowchart-template-mermaid)
8. [Common Patterns](#common-patterns)
9. [Answer Firewall (web)](#answer-firewall-web)

> **Scope note.** "Web components" here means reusable UI building blocks, not the W3C Custom Elements spec. The patterns below are framework-agnostic CSS plus React function components; port the same class contract to Svelte/Vue/Web Components if you prefer.

---

## Design Tokens

The **background** colors are carried over verbatim from `latex-templates.md` so the site stays visually consistent with any PDFs already produced by the pipeline. The **accent** colors (border + title text) are web-refined: the LaTeX frames used `x!50!black` blends, which translate to muddy near-black values on screen, so each accent is a clean darker shade of the *same hue* as its background.

```css
:root {
  /* ---- Study Guide theme (blue/teal) — backgrounds verbatim from LaTeX ---- */
  --sg-bg:            #FFFFFF;  /* page */
  --classify-bg:      #F3E5F5;  /* Classification  (was classifybg) */
  --method-bg:        #E8F4F8;  /* Method          (was methodbg)   */
  --example-bg:       #FFF3E0;  /* Worked Example & Proof (was proofbg) */
  --hint-bg:          #FFF8E1;  /* Hint            (was hintbg)     */
  --gap-bg:           #E3F2FD;  /* Find Your Gap   (was gapbg)      */
  --insight-bg:       #E8F5E9;  /* Insight         (was insightbg)  */
  --error-bg:         #FFEBEE;  /* Common Error    (was errorbg)    */

  /* accents: border + title text (web-refined, hue-matched) */
  --classify-accent:  #8E24AA;
  --method-accent:    #0277BD;
  --example-accent:   #E65100;
  --hint-accent:      #F57F17;
  --gap-accent:       #1565C0;
  --insight-accent:   #2E7D32;
  --error-accent:     #C62828;

  /* micro-diagnostic printed-answer box (was \fcolorbox{gray}{white!90!gray}) */
  --answer-bg:        #F5F5F5;
  --answer-border:    #9E9E9E;

  /* ---- Solutions Manual / Answer Sheet theme (cream/parchment) — verbatim ---- */
  --sol-page-bg:      #FFF8F0;  /* pagebg     */
  --sol-stepbox:      #FAF0E6;  /* stepbox    */
  --sol-insight-text: #1B5E20;  /* insightgreen        */
  --sol-insight-bg:   #E8F5E9;  /* insightlightgreen   */
  --sol-error-text:   #B71C1C;  /* errorred            */
  --sol-error-bg:     #FFEBEE;  /* errorlightred       */
  --sol-verif-text:   #0277BD;  /* verifblue           */
  --sol-verif-bg:     #E1F5FE;  /* verifbluelite       */

  /* ---- shared ---- */
  --ink:              #1A1A1A;
  --rule:             rgba(0,0,0,0.12);
  --radius:           10px;
  --box-pad:          1rem 1.15rem;
  --measure:          72ch;      /* reading width; analog of 1in margins */
  --font-body:        ui-serif, "Iowan Old Style", "Palatino Linotype", Georgia, serif;
  --font-ui:          system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
```

**[delta] Classification box hue.** The LaTeX original paired a purple background (`classifybg`) with a *blue* frame (`blue!50!black`) — a small inconsistency. The web token harmonizes it to a purple accent (`--classify-accent`). If you need pixel-parity with existing PDFs, set `--classify-accent: #000080` instead.

```css
/* base box — every callout shares this skeleton */
.box {
  background: var(--box-bg, #fff);
  border: 1px solid var(--box-accent, var(--rule));
  border-left: 4px solid var(--box-accent, var(--rule));
  border-radius: var(--radius);
  padding: var(--box-pad);
  margin: 1rem 0;
  font-family: var(--font-body);
  color: var(--ink);
}
.box__title {
  font-family: var(--font-ui);
  font-weight: 700;
  font-size: 0.95rem;
  letter-spacing: 0.01em;
  color: var(--box-accent);
  margin: 0 0 0.5rem;
}
.box ol, .box ul { margin: 0.25rem 0 0.25rem 1.25rem; }
```

---

## Math Rendering (KaTeX)

The PDF pipeline used `amsmath`/`amssymb` via pdflatex. On the web, render with **KaTeX** (faster and lighter than MathJax for static content; supports `\boxed`, `\frac`, `\displaystyle`, matrices, `align`).

**Setup (auto-render, framework-free):**

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16/dist/katex.min.css">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16/dist/katex.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16/dist/contrib/auto-render.min.js"
  onload="renderMathInElement(document.body, {
    delimiters: [
      {left:'$$', right:'$$', display:true},
      {left:'\\[', right:'\\]', display:true},
      {left:'\\(', right:'\\)', display:false}
    ]
  });"></script>
```

**Setup (React):** use `react-katex` — `<InlineMath math="..." />` and `<BlockMath math="..." />`.

**Conventions carried from the LaTeX `Common Patterns`:**

| LaTeX convention | Web equivalent |
| --- | --- |
| `\[ ... \]` display math | `\[ ... \]` (KaTeX display delimiter) or `<BlockMath>` |
| inline `$\displaystyle \frac{a}{b}$` | `\(\displaystyle \frac{a}{b}\)` or `<InlineMath math="\\displaystyle \\frac{a}{b}" />` |
| `\boxed{answer}` for final answers | `\boxed{answer}` — KaTeX renders it natively |
| `\sout{...}` (ulem) for errors | CSS `text-decoration: line-through` — see Common Patterns |

**[delta]** Never paste raw `$$...$$` from the homework directly into JSX string literals without escaping backslashes (`\\frac`). Store problem LaTeX in a data file and pass it as a string prop; do not template it into markup where a stray `{` breaks the parser.

---

## Box Components

One parameterized component covers six of the seven box types (Classification, Method, Worked Example, Hint, Insight, Common Error, Proof Scaffolding share the same skeleton). **Find Your Gap** is special — it nests a printed-answer sub-box — so it gets its own component.

**Variant → token map:**

| Variant | `--box-bg` | `--box-accent` | Source box |
| --- | --- | --- | --- |
| `classification` | `--classify-bg` | `--classify-accent` | Classification |
| `method` | `--method-bg` | `--method-accent` | Method |
| `example` | `--example-bg` | `--example-accent` | Worked Example |
| `hint` | `--hint-bg` | `--hint-accent` | Hint (progressive) |
| `insight` | `--insight-bg` | `--insight-accent` | Insight |
| `error` | `--error-bg` | `--error-accent` | Common Error |
| `proof` | `--example-bg` | `--example-accent` | Proof Scaffolding |
| `gap` | `--gap-bg` | `--gap-accent` | Find Your Gap |

```css
.box--classification { --box-bg: var(--classify-bg); --box-accent: var(--classify-accent); }
.box--method         { --box-bg: var(--method-bg);   --box-accent: var(--method-accent);   }
.box--example,
.box--proof          { --box-bg: var(--example-bg);  --box-accent: var(--example-accent);  }
.box--hint           { --box-bg: var(--hint-bg);     --box-accent: var(--hint-accent);     }
.box--insight        { --box-bg: var(--insight-bg);  --box-accent: var(--insight-accent);  }
.box--error          { --box-bg: var(--error-bg);    --box-accent: var(--error-accent);    }
.box--gap            { --box-bg: var(--gap-bg);      --box-accent: var(--gap-accent);      }
```

**HTML pattern (vanilla):**

```html
<section class="box box--method">
  <p class="box__title">Method</p>
  <p><strong>Recipe:</strong></p>
  <ol>
    <li>Step one…</li>
    <li>Step two…</li>
  </ol>
  <p><strong>Why it works:</strong> short explanation at student level.</p>
</section>
```

**React component (covers all variants except gap):**

```jsx
const TITLES = {
  classification: "Classification",
  method: "Method",
  example: "Worked Example",
  hint: "Hint",
  insight: "Insight",
  error: "Common Error",
  proof: "Proof Scaffolding",
};

export function Box({ variant = "method", title, children }) {
  return (
    <section className={`box box--${variant}`}>
      <p className="box__title">{title ?? TITLES[variant]}</p>
      {children}
    </section>
  );
}
```

**Find Your Gap (with printed-answer sub-box):**

```css
.gap__diagnostic { margin: 0.75rem 0; }
.gap__answer {
  background: var(--answer-bg);
  border: 1px solid var(--answer-border);
  border-radius: 6px;
  padding: 0.5rem 0.75rem;
  margin-top: 0.4rem;
  font-size: 0.95em;
}
.gap__answer::before {
  content: "Answer";
  display: block;
  font-family: var(--font-ui);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--answer-border);
  margin-bottom: 0.2rem;
}
```

```jsx
export function FindYourGap({ methodName, diagnostics, gapMessage }) {
  // diagnostics: [{ step, prompt, answer }]
  return (
    <section className="box box--gap">
      <p className="box__title">Find Your Gap — {methodName}</p>
      {diagnostics.map((d) => (
        <div className="gap__diagnostic" key={d.step}>
          <p><strong>Step {d.step} Diagnostic:</strong> {d.prompt}</p>
          <div className="gap__answer">{d.answer}</div>
        </div>
      ))}
      {gapMessage && <p style={{ marginTop: "0.75rem" }}><em>{gapMessage}</em></p>}
    </section>
  );
}
```

> The printed diagnostic answer is **allowed** to be visible — it uses *different numbers* than the homework (see Answer Firewall). It is the homework's own answers that must never reach the Study Guide bundle.

**Common Error strikethrough** (analog of `\sout`):

```html
<section class="box box--error">
  <p class="box__title">Common Error</p>
  <p><strong>Wrong:</strong> <span class="strike">cancel x before factoring</span></p>
  <p><strong>Correct:</strong> factor first, then cancel.</p>
</section>
```

```css
.strike { text-decoration: line-through; text-decoration-color: var(--error-accent); }
```

---

## Study Guide Template

Theme: blue/teal. Organized **by method** (not by problem). The page-shell mirrors the LaTeX three-zone layout.

**Page shell / header-footer** (analog of `fancyhdr`):

```css
.sg-page { max-width: var(--measure); margin: 0 auto; padding: 2rem 1.5rem 4rem; background: var(--sg-bg); }
.sg-header { display: flex; justify-content: space-between; font-family: var(--font-ui);
             font-size: 0.85rem; border-bottom: 1px solid var(--rule); padding-bottom: 0.5rem; }
.sg-section-title { color: var(--method-accent); font-family: var(--font-ui);
                    font-size: 1.5rem; font-weight: 700; margin: 2rem 0 1rem; }
```

**Layout (same zones as the LaTeX pages 1 / 2 / 3+):**

1. **Top zone** — title, "How to Use This Guide", Problem-to-Method Mapping Table, step-by-step instructions, estimated study time. On the web this is the landing/route index rather than a literal page 1.
2. **Flowchart zone** — Method Selection Flowchart (see Mermaid template).
3. **Method sections** — one per method, each with the seven components in order: Classification → Method → Worked Example → "Your Turn" (progressive Hints) → Find Your Gap → Insight → Common Error.

**How to Use This Guide** (analog of the LaTeX intro tcolorbox):

```html
<section class="box box--classification">
  <p class="box__title">How to Use This Guide</p>

  <h3>Problem-to-Method Mapping Table</h3>
  <table class="map-table">
    <thead><tr><th>Problem</th><th>Method</th><th>When to Use</th></tr></thead>
    <tbody>
      <tr><td>1</td><td><a href="#m1">Factor &amp; Cancel (§1)</a></td><td>0/0, polynomial/polynomial</td></tr>
    </tbody>
  </table>

  <h3>Steps</h3>
  <ol>
    <li><strong>Read the problem.</strong> Identify its type from the table.</li>
    <li><strong>Open the matching section.</strong> Each has an example, hints, and a diagnostic.</li>
    <li><strong>Do "Your Turn."</strong> Use hints only if stuck.</li>
    <li><strong>Run "Find Your Gap."</strong> Wrong answer = your gap.</li>
    <li><strong>Read Insight and Common Error.</strong> These show up on exams.</li>
  </ol>

  <p><strong>Timeline:</strong> ~20–30 min per section. Total: <em>[estimate]</em> hours.</p>
</section>
```

```css
.map-table { width: 100%; border-collapse: collapse; margin: 0.5rem 0; font-size: 0.95rem; }
.map-table th, .map-table td { border: 1px solid var(--rule); padding: 0.45rem 0.6rem; text-align: left; }
.map-table th { font-family: var(--font-ui); background: var(--method-bg); }
```

**[delta] Navigation.** The mapping-table "Method" cells become in-page anchor links (`#m1`); on the PDF they were just text references. A sticky table-of-methods sidebar is the natural web addition.

---

## Solutions Manual Template

Theme: cream/parchment. Organized **by problem number**. One section per problem.

```css
.sol-page { max-width: var(--measure); margin: 0 auto; padding: 2rem 1.5rem 4rem;
            background: var(--sol-page-bg); color: var(--ink); font-family: var(--font-body); }
.sol-problem-title { font-family: var(--font-ui); font-weight: 700; font-size: 1.35rem; margin: 2.5rem 0 0.75rem; }
.sol-statement { background: var(--sol-stepbox); border: 1px solid rgba(0,0,0,0.25);
                 border-radius: 8px; padding: var(--box-pad); margin: 0.5rem 0 1rem; }
.sol-step { margin: 0.4rem 0; }
.sol-step strong { font-family: var(--font-ui); }
.sol-final { margin: 1rem 0; font-size: 1.05rem; }       /* hosts \boxed{} */
.sol-verify { background: var(--sol-verif-bg); color: var(--sol-verif-text);
              border-left: 4px solid var(--sol-verif-text); border-radius: 6px;
              padding: 0.6rem 0.9rem; margin: 0.75rem 0; }
.sol-divider { border: none; border-top: 1px solid var(--rule); margin: 2.5rem 0; }
```

The Insight and Common Error callouts here use the cream theme's dark-text-on-light-tint pair (`--sol-insight-*`, `--sol-error-*`), distinct from the Study Guide's accents:

```css
.box--sol-insight { --box-bg: var(--sol-insight-bg); --box-accent: var(--sol-insight-text); }
.box--sol-error   { --box-bg: var(--sol-error-bg);   --box-accent: var(--sol-error-text);   }
```

**Per-problem markup:**

```html
<article class="sol-problem">
  <h2 class="sol-problem-title">Problem 3: Limit by Conjugate</h2>
  <div class="sol-statement">\[ \lim_{x\to 4}\frac{\sqrt{x}-2}{x-4} \]</div>
  <p><strong>Method:</strong> Rationalize the numerator (0/0 with a radical).</p>
  <p class="sol-step"><strong>Step 1:</strong> …</p>
  <p class="sol-final"><strong>Final Answer:</strong> \[ \boxed{\tfrac{1}{4}} \]</p>
  <div class="sol-verify"><strong>Verification:</strong> numeric check at x = 4.001 → ≈ 0.2500.</div>
  <section class="box box--sol-insight"><p class="box__title">Insight</p>…</section>
  <section class="box box--sol-error"><p class="box__title">Common Error</p>…</section>
  <hr class="sol-divider">
</article>
```

---

## Answer Sheet Template

Theme: cream. A single quick-check table — no work, no explanations. All sub-parts as separate rows.

```html
<section class="answer-sheet sol-page">
  <header style="text-align:center">
    <h1>Homework [N] — Answer Sheet</h1>
    <p>[Course] · [Instructor] · [Term]</p>
  </header>
  <table class="answer-table">
    <thead><tr><th>Problem</th><th>Final Answer</th></tr></thead>
    <tbody>
      <tr><td>1a</td><td>\( \tfrac{3}{5} \)</td></tr>
      <tr><td>1b</td><td>\( -2 \)</td></tr>
    </tbody>
  </table>
</section>
```

```css
.answer-table { width: 100%; max-width: 36rem; margin: 1.5rem auto; border-collapse: collapse; }
.answer-table th, .answer-table td { border: 1px solid rgba(0,0,0,0.3); padding: 0.7rem 1rem; }
.answer-table th { font-family: var(--font-ui); background: var(--sol-stepbox); }
.answer-table td:first-child { text-align: center; width: 6rem; font-weight: 600; }
```

> **Firewall consequence:** the Answer Sheet and Solutions Manual are the *only* artifacts that may contain homework answers. Keep them on routes/data sources that the Study Guide never imports (see Answer Firewall).

---

## Flowchart Template (Mermaid)

**[delta]** TikZ → **Mermaid** `flowchart TD`. Decision diamonds become `{...}`, endpoints become `([...])`, edge labels become `|YES|`/`|NO|`. Same rules carry over: diamond text ≤ 5 words, endpoints reference section numbers, max depth 4–5.

```html
<pre class="mermaid">
flowchart TD
  start([Start: Your Problem]) --> d1{Continuity question?}
  d1 -->|YES| s_cont([§ Continuity])
  d1 -->|NO|  d2{Show a zero exists?}
  d2 -->|YES| s_ivt([§ IVT])
  d2 -->|NO|  d3{Direct sub finite?}
  d3 -->|YES| s_sub([§ Direct Sub])
  d3 -->|NO|  d4{Result is 0/0?}
  d4 -->|YES| d5{Involves a radical?}
  d4 -->|NO|  d6{x to infinity?}
  d5 -->|YES| s_conj([§ Conjugate])
  d5 -->|NO|  s_fac([§ Factor &amp; Cancel])
  d6 -->|YES| s_inf([§ Limits at Infinity])
</pre>
<script type="module">
  import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
  mermaid.initialize({ startOnLoad: true, theme: "base",
    themeVariables: { primaryColor: "#E3F2FD", lineColor: "#1565C0",
                      primaryBorderColor: "#1565C0", fontFamily: "system-ui" } });
</script>
```

Theme variables above reuse the `gap` palette so the flowchart matches the Study Guide. Decision text mirrors the sharp-prompt limits decision tree; adapt the tree to each assignment's method mix. For >8 methods, split into sub-flowcharts by problem type (same rule as the LaTeX original).

---

## Common Patterns

**Strikethrough errors** — `text-decoration: line-through` (replaces `\sout`); see `.strike` above.

**Boxed answers** — `\boxed{...}` inside KaTeX; no extra CSS needed. Reserve it for final answers in the Solutions Manual, same as the LaTeX rule.

**Inline display fractions** — `\(\displaystyle \frac{a}{b}\)`; use `\[...\]` for true display blocks (don't use `$$...$$` in JSX string props without escaping).

**Multi-part problems** — ordered list with lettered markers (analog of `enumerate[label=(\alph*)]`):

```css
.parts { list-style: lower-alpha; margin-left: 1.5rem; }
.parts > li { margin: 0.4rem 0; }
```

**Print stylesheet** — preserves continuity with the original PDF deliverables: a student can still print any artifact to a clean PDF. **[delta]** This is the web replacement for `pdflatex`.

```css
@media print {
  nav, .sidebar, .no-print { display: none !important; }
  .sg-page, .sol-page { max-width: none; margin: 0; padding: 0.75in; }
  .box { break-inside: avoid; }                 /* don't split a callout across pages */
  .sol-problem { break-inside: avoid; }
  .sg-section, .sol-problem { break-after: page; } /* analog of \newpage per section */
  .answer-sheet { break-after: avoid; }            /* single page */
  a[href^="#"] { color: inherit; text-decoration: none; }
  body { background: #fff; }                        /* drop cream tint for ink economy */
}
```

**Component checklist (parity with the LaTeX box set):** Classification · Method · Worked Example · Hint · Find Your Gap · Insight · Common Error · Proof Scaffolding · Flowchart · Mapping Table — all present above.

---

## Answer Firewall (web)

The single most important constraint, carried from `sharp-prompt.md` — and **stricter on the web than in print**, because a shipped site exposes more surface than a PDF.

**What carries over unchanged:** the Study Guide must never contain a homework answer (number, expression, or a derivable intermediate that gives it away). Worked examples use *different* problems; hints are structural only; micro-diagnostics use *different* numbers.

**The web-specific threat.** A PDF is a flat file you grep once. A site ships an HTML payload, a JS bundle, and often JSON data files and API responses — and a curious student can open DevTools and read all of it. An answer that never appears on screen can still sit in the bundle. So:

1. **Structural separation (architecture, not vigilance).** Put homework answers in a data source the Study Guide build *cannot* import. E.g.: `content/solutions/*` and `content/answers/*` for the Solutions Manual and Answer Sheet routes; `content/guide/*` for the Study Guide route. The guide route imports only `content/guide/*`. If the answers module is never in the guide's dependency graph, no answer can leak into the guide bundle by construction.

2. **Build-time firewall check (replaces the LaTeX grep).** After build, scan the *Study Guide's emitted assets only* for every homework answer value; fail the build on any match.

```bash
# fails the build if any homework answer string lands in the guide bundle
grep -RFf homework-answers.txt dist/guide/ && { echo "FIREWALL BREACH"; exit 1; } || echo "firewall OK"
```

3. **No answer-checking against homework values.** If the site grades micro-diagnostics interactively, check against the *diagnostic* answers (different numbers) — never ship the homework answer set to the client for an "is this right?" feature on the guide. Any real grading of homework answers belongs server-side, behind the Solutions route, not in the guide.

4. **Watch the new leak vectors** that don't exist in print: prefetch/preload of the solutions route from the guide, a shared search index that ingests all content, sourcemaps, and SSR'd JSON state (`__NEXT_DATA__` and equivalents). Keep solutions/answers out of anything the guide page hydrates with.

Everything else from the LaTeX verification checklist still applies (every problem in Solutions + Answer Sheet; every needed method in the Guide; worked examples different; diagnostics different; math spot-check; flowchart endpoints reachable). The web build just adds steps 1–4 above on top.
