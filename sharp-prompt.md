# Sharp Meta-Prompt

The full Sharp meta-prompt for the Math Study Package Generator, refined through 3 Sustainer iterations (580→780→870→Sharp) and one Validator amendment (micro-diagnostic exercises replacing self-report Gap Locator).

Read this file when you need detailed guidance on any aspect of the generation process beyond what's in SKILL.md.

## Table of Contents

1. [Parameters](#parameters)
2. [Answer Firewall](#answer-firewall)
3. [Study Guide Specifications](#study-guide-specifications)
4. [Solutions Manual Specifications](#solutions-manual-specifications)
5. [Answer Sheet Specifications](#answer-sheet-specifications)
6. [Method Module Structure](#method-module-structure)
7. [Micro-Diagnostic Specification](#micro-diagnostic-specification)
8. [Proof-Based Problem Handling](#proof-based-problem-handling)
9. [Flowchart Specifications](#flowchart-specifications)
10. [Error Detection](#error-detection)
11. [Verification Checklist](#verification-checklist)

---

## Parameters

The following parameters must be determined (from the homework file or by asking the user) before generation:

| Parameter | Description | Example |
|-----------|-------------|---------|
| `COURSE` | Course name and level | AP Calculus AB |
| `HW_NUMBER` | Assignment identifier | Homework 1 |
| `TOPIC` | Primary topic(s) | Limits & Continuity |
| `INSTRUCTOR` | Teacher name | Mrs. Ramirez |
| `TERM` | Semester and year | Fall 2026 |
| `STUDENT_NAME` | Student name (optional) | Kieran |
| `TEXTBOOK` | Reference text (optional) | Stewart, Calculus: ET |
| `SECTIONS` | Relevant textbook sections (optional) | §1.1–1.8, 2.5 |

If TEXTBOOK is not provided, use standard mathematical vocabulary without reference to any specific text.

---

## Answer Firewall

This is the most critical constraint in the system.

**Rule**: The Study Guide must NEVER contain any specific homework answer, whether as a number, expression, or derivable intermediate result that gives away the final answer.

**Enforcement mechanisms**:

1. **Worked Examples**: Must use a DIFFERENT problem than any homework problem. Same method, similar or slightly lower difficulty, but different numbers/functions.

2. **Hints**: Provide structural guidance only.
   - ALLOWED: "Your answer should be a single-digit integer" or "Your answer is a fraction less than 1"
   - FORBIDDEN: "The answer is 4" or "You should get 8/5"
   - EDGE CASE: "Substitute x = 3 to get 2(9) - 5(3) + 1" is ALLOWED because it shows the process step, not the final evaluated result. But "Simplify to get 4" is FORBIDDEN.

3. **Micro-Diagnostics**: Must use DIFFERENT numbers than the homework. The diagnostic tests the SKILL (e.g., "can you factor x² - 25?") not the homework problem (e.g., "factor x² - 16").

4. **Verification**: After generating the Study Guide, grep for all homework answer values. Any match must be reviewed and removed/replaced.

---

## Study Guide Specifications

### Organization
- Organized by METHOD, not by problem number
- If multiple problems use the same method, they share one section
- Each section is self-contained: a student can read just the section they need

### Page Structure
- **Page 1**: Title page + "How to Use This Guide" + Problem-to-Method Mapping Table + Instructions + Timeline
- **Page 2**: Method Selection Flowchart (full page, TikZ)
- **Pages 3+**: Method sections (§1, §2, ...) with all components

### Per-Method Section Components (in order)
1. Section header: `§N: [Method Name]`
2. Classification Box (purple bg): When to use / Does NOT apply if
3. Method Box (light blue bg): Numbered recipe + "Why it works"
4. Worked Example (orange bg): Different problem, full solution, boxed answer
5. "Your Turn" for each homework problem using this method:
   - Problem statement
   - Progressive Hints (3-4 boxes, yellow bg, numbered Hint 1/2/3/4)
   - Hints increase in specificity but never reveal the answer
6. "Find Your Gap" micro-diagnostic exercises (blue bg): see Micro-Diagnostic Specification
7. Insight Box (green bg): exam tip, shortcut, or connection to future topic
8. Common Error Box (red bg): specific mistake with strikethrough + correction

### Multi-Part Problem Handling
- If parts (a), (b) share the same method: one section, separate "Your Turn" subsections
- If parts use different methods: each part goes in its respective method section
- The Problem-to-Method Mapping Table shows all sub-parts explicitly

### Token/Length Budget
- Target: 15-25 pages for a typical homework (7-10 problems)
- Each method section: 2-3 pages
- Flowchart: exactly 1 page
- If the assignment has >8 distinct methods, consider splitting the flowchart into 2 sub-flowcharts

---

## Solutions Manual Specifications

### Organization
- Organized by PROBLEM NUMBER (in assignment order)
- Each problem is a standalone section

### Per-Problem Structure
1. Problem header with short descriptive title
2. Problem statement in a tcolorbox
3. Method identification line
4. Numbered steps with full algebra
5. Boxed final answer
6. Verification (numerical check, derivative check, or alternative method)
7. Insight callout (dark green)
8. Common Error callout (dark red)
9. Horizontal rule separator

### Verification Types
- **Numerical**: Plug answer back into original (e.g., check limit numerically)
- **Derivative check**: If the problem is an integral, differentiate the answer
- **Alternative method**: Solve a different way and confirm same answer
- **Shortcut confirmation**: Use a known shortcut to verify (e.g., leading coefficient ratio for limits at infinity)

---

## Answer Sheet Specifications

- Single page
- Simple table: Problem # | Final Answer
- Same cream/parchment theme as Solutions Manual
- No work shown, no explanations
- Include ALL sub-parts as separate rows

---

## Method Module Structure

Every method module (whether from the library or newly created) must have these seven components:

1. **Classification Box**: When to use (1-2 concrete conditions) + Does NOT apply if (1-2 exclusions)
2. **Method Box**: Numbered recipe (3-6 steps) + "Why it works" (2-3 sentences at student level)
3. **Worked Example**: Different problem, same method, full step-by-step, boxed answer
4. **Micro-Diagnostics**: 2-5 tiny problems with printed answers (see next section)
5. **Insight Box**: Exam tip, shortcut, or connection to future topics
6. **Common Error Box**: Specific mistake with strikethrough + correction + memory aid
7. **Proof Scaffolding** (for proof-based methods only): replaces standard "Your Turn" hints

---

## Micro-Diagnostic Specification

The Validator identified that self-report checklists ("Can you factor? Yes/No") fail for students who are "confidently wrong." Micro-diagnostics are the fix: behavioral tests that reveal gaps.

### Design Rules

1. **One diagnostic per recipe step** (or per key sub-skill within a step)
2. **Different numbers** than the homework — test the SKILL, not the specific problem
3. **Printed answer** immediately below each exercise, in a gray-bordered box
4. **Standalone**: Each diagnostic can be attempted independently (no dependencies between diagnostics)
5. **Difficulty**: Equal to or slightly below the homework problem difficulty
6. **Format**: "Step N Diagnostic: [tiny problem]" → [gray box with answer]

### What Makes a Good Diagnostic

- **Step 1 (confirm 0/0)**: "Evaluate [expression] at x = [value]. Is the result 0/0?"
- **Step 2 (factor)**: "Factor [polynomial]."
- **Step 3 (cancel)**: "Simplify [already-factored expression]."
- **Step 4 (substitute)**: "Evaluate [simple fraction]."

Each diagnostic isolates exactly ONE sub-skill. A student who fails diagnostic 3 but passes 1, 2, and 4 knows their gap is canceling common factors.

### Gap Message
After the last diagnostic: "If you got different answers, you have a [specific type] gap. Review: [specific thing to review]."

---

## Proof-Based Problem Handling

For problems requiring proof (IVT, MVT, EVT, epsilon-delta, induction):

### Use Proof Scaffolding instead of standard Hints

```
What you need to show: [precise statement]
Suggested approach: [theorem name + what you need to verify]
Checkpoint 1: [first key fact to establish — often "why is f continuous?"]
Checkpoint 2: [key computation — often "evaluate f at endpoints"]
```

### In the Study Guide
- The method section uses a **Proof Scaffolding box** for the "Your Turn"
- The worked example shows a complete proof for a DIFFERENT problem
- Micro-diagnostics test individual proof steps (e.g., "Is g(x) = x⁴ - 2x continuous? Why?")

### In the Solutions Manual
- Show the proof with explicit theorem citation
- Label each step of the theorem's hypothesis check
- Include the conclusion sentence with formal IVT/MVT language

---

## Flowchart Specifications

### Layout
- Vertical primary flow (top to bottom)
- Decision diamonds branch left (YES) and right (NO), or down (YES) and right (NO)
- Endpoint rounded rectangles reference section numbers (§1, §2, etc.)

### Sizing
- `node distance=2.5cm and 3cm` minimum
- Diamond `aspect=2.5`, `text width=2.5cm`
- Diamond text: ≤ 5 words (abbreviate aggressively)
- Edge labels: YES/NO in `\tiny` font
- Arrow style: 1.5pt line width, blue!70!black color

### Decision Order (for limits)
A sensible default decision tree for limit problems:
1. Is this a continuity question? → §Continuity
2. Is this "show a zero exists"? → §IVT
3. Does direct substitution give a finite number? → §Direct Sub
4. Is the result 0/0?
   - YES: Involves √? → §Conjugate
   - YES: Involves sin/cos at x=0? → §Trig Limits
   - YES: Polynomial/polynomial? → §Factor & Cancel
5. Is x → ±∞? → §Limits at Infinity

Adapt the tree to the specific assignment's method mix.

---

## Error Detection

Before delivering, scan for these common generation errors:

1. **Answer leak**: Homework answer appears in Study Guide (grep for numerical values)
2. **Worked example duplicate**: Worked example IS the homework problem (must be different)
3. **Micro-diagnostic leak**: Diagnostic uses the same numbers as homework
4. **Missing method**: A homework problem's method has no section in the Study Guide
5. **Missing problem**: A problem doesn't appear in the Solutions Manual or Answer Sheet
6. **Math error**: Solutions Manual answer is incorrect (spot-check 2 random problems)
7. **LaTeX compilation error**: Unclosed environments, missing $ signs, TikZ overflow

---

## Verification Checklist

Run this checklist before delivering the final artifacts:

- [ ] All three PDFs compile without errors
- [ ] Every homework problem appears in Solutions Manual
- [ ] Every homework problem appears in Answer Sheet
- [ ] Every method needed has a section in Study Guide
- [ ] Answer Firewall: no homework answers in Study Guide (grep check)
- [ ] Worked examples use DIFFERENT problems
- [ ] Micro-diagnostics use DIFFERENT numbers
- [ ] Math spot-check: re-computed 2 random problems, answers match
- [ ] Flowchart: all endpoints reachable, no orphan nodes
- [ ] Proof Scaffolding used for proof-based problems (not standard hints)
- [ ] Page count reasonable (Study Guide: 15-25 pages)
