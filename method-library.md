# Method Library

Pre-validated method modules for the Math Study Package Generator. Each module has been tested through the Maxwell Framework Sustainer loop (3 iterations to Sharp) and one Validator amendment (micro-diagnostic exercises).

## Table of Contents

1. [Direct Substitution](#1-direct-substitution)
2. [Factor and Cancel](#2-factor-and-cancel)
3. [Conjugate/Rationalization](#3-conjugaterationalization)
4. [Special Trigonometric Limits](#4-special-trigonometric-limits)
5. [Limits at Infinity](#5-limits-at-infinity)
6. [Piecewise Continuity](#6-piecewise-continuity)
7. [Intermediate Value Theorem](#7-intermediate-value-theorem)
8. [First-Order Separable ODE](#8-first-order-separable-ode)
9. [First-Order Linear ODE (Integrating Factor)](#9-first-order-linear-ode)
10. [Exact Equations](#10-exact-equations)
11. [Second-Order Constant Coefficient (Homogeneous)](#11-second-order-constant-coefficient)
12. [Variation of Parameters](#12-variation-of-parameters)

---

## Module Structure

Every method module follows this exact structure. When creating a NEW module for an unlisted method, replicate this structure exactly.

```
### Classification Box
- "When to use": 1-2 concrete conditions
- "Does NOT apply if": 1-2 exclusion conditions

### Method Box
- "Recipe": numbered steps (3-6 steps)
- "Why it works": 2-3 sentences explaining the mathematical reasoning at the student's level

### Worked Example
- A DIFFERENT problem than the homework (same method, similar difficulty)
- Full step-by-step solution matching the recipe numbering
- Boxed final answer

### Micro-Diagnostic Exercises ("Find Your Gap")
- 2-5 tiny problems, one per recipe step
- Uses DIFFERENT NUMBERS than the homework
- Printed answers in gray boxes immediately below each exercise
- If the student gets one wrong, that step is their gap

### Insight Box
- Exam tip, shortcut, or connection to future topic
- 1-3 sentences

### Common Error Box
- Specific mistake with strikethrough showing wrong approach
- Correct approach shown below
- Memory aid or verification trick
```

---

## 1. Direct Substitution

### Classification
- **When to use**: Plug the value into the function. If you get a real number (not 0/0, ∞/∞, etc.), that IS the limit.
- **Does NOT apply if**: Substitution gives an indeterminate form.

### Method Recipe
1. Substitute x = a into the function.
2. Simplify.
3. The result is the limit.

### Why It Works
A function is continuous at a point when lim_{x→a} f(x) = f(a). Polynomials, exponentials, trig functions, and rational functions (where denominator ≠ 0) are continuous everywhere in their domain.

### Worked Example Template
**Find:** lim_{x→2} (3x² - x + 4)
- Step 1: Substitute x = 2: 3(4) - 2 + 4
- Step 2: Simplify: 12 - 2 + 4
- Step 3: Result: **14**

### Micro-Diagnostic Template
- Step 1: Evaluate 5(3)² - 2(3) + 7. **Answer: 46**
- Step 2: Evaluate (e⁰ + sin(0))/(1+1). **Answer: 1/2**

### Insight
Direct substitution is always your first move. If it works, you're done in 10 seconds. On AP multiple choice, try this before anything else.

### Common Error
cos(0) = 0 instead of cos(0) = 1. Memory aid: cos starts at 1 on the unit circle (the point (1, 0)).

---

## 2. Factor and Cancel

### Classification
- **When to use**: Direct substitution gives 0/0, AND both numerator and denominator are polynomials.
- **Does NOT apply if**: Expression involves square roots, trig, or exponentials.

### Method Recipe
1. Confirm 0/0 by substituting.
2. Factor the numerator.
3. Factor the denominator.
4. Cancel the common factor.
5. Substitute into the simplified expression.

### Why It Works
The common factor (x - a) is zero at x = a, causing 0/0. Canceling removes the problem. The simplified function equals the original everywhere except at x = a. Since limits don't care about the value AT the point, only NEAR it, the simplified expression gives the correct limit.

### Worked Example Template
**Find:** lim_{x→-3} (x² - 9)/(x² + 5x + 6)
- Step 1: Check: both give 0. Confirmed 0/0.
- Step 2: Factor num: (x-3)(x+3)
- Step 3: Factor denom: (x+2)(x+3)
- Step 4: Cancel (x+3): (x-3)/(x+2)
- Step 5: Sub x = -3: (-6)/(-1) = **6**

### Micro-Diagnostic Template
- Step 1: Evaluate 2²-4 and 2²+2-6 to check both are zero. **Answer: 0 and 0**
- Step 2: Factor x²-25. **Answer: (x-5)(x+5)**
- Step 3: Factor x²+x-12. **Answer: (x+4)(x-3)**
- Step 4: Simplify (x-2)(x+3)/((x-2)(x+5)). **Answer: (x+3)/(x+5)**
- Step 5: Evaluate (7+3)/(7+5). **Answer: 10/12 = 5/6**

### Insight
The 0/0 form means there's a "hole" in the graph. The limit tells you the y-coordinate of that hole.

### Common Error
Factoring x²-3x-4 as (x-2)(x+2) instead of (x-4)(x+1). Always expand to check.

---

## 3. Conjugate/Rationalization

### Classification
- **When to use**: Direct substitution gives 0/0, AND expression contains a square root.
- **Does NOT apply if**: No square root present (use factoring instead).

### Method Recipe
1. Confirm 0/0.
2. Identify the conjugate (change the sign between terms with/without √).
3. Multiply numerator and denominator by the conjugate.
4. Simplify using (a-b)(a+b) = a²-b².
5. Cancel the common factor.
6. Substitute.

### Why It Works
The conjugate multiplication converts the square root into a polynomial via the difference-of-squares identity, creating a factor that cancels with the denominator.

### Worked Example Template
**Find:** lim_{x→4} (2-√x)/(x-4)
- Step 1: 0/0 confirmed
- Step 2: Conjugate of (2-√x) is (2+√x)
- Step 3: Multiply top and bottom
- Step 4: Numerator becomes 4-x = -(x-4)
- Step 5: Cancel (x-4): -1/(2+√x)
- Step 6: Sub x=4: -1/4 = **-1/4**

### Micro-Diagnostic Template
- Step 1: Is (√16-4)/(16-16) indeterminate? **Answer: Yes, 0/0**
- Step 2: What is the conjugate of (√x - 5)? **Answer: (√x + 5)**
- Step 3-4: Expand (√x - 5)(√x + 5). **Answer: x - 25**
- Step 5: Simplify (x-25)/((x-25)(√x+5)). **Answer: 1/(√x+5)**
- Step 6: Evaluate 1/(√25 + 5). **Answer: 1/10**

### Insight
This limit is secretly computing the derivative of √x using the definition f'(a) = lim_{x→a} (f(x)-f(a))/(x-a).

### Common Error
Writing (√x - 3)(√x + 3) = x - 3 instead of x - 9. Remember: b² = 3² = 9, not 3.

---

## 4. Special Trigonometric Limits

### Classification
- **When to use**: Direct substitution gives 0/0, AND expression involves sin or cos as x→0.
- **Does NOT apply if**: No trig functions, or limit point isn't zero.

### Method Recipe
1. Confirm 0/0.
2. Identify the goal: create sin(□)/□ where □ is the same expression.
3. Multiply and divide to match: factor out constants to get sin(kx)/(kx).
4. Apply: lim_{θ→0} sin(θ)/θ = 1.
5. Simplify.

### Why It Works
The limit sin(θ)/θ → 1 as θ→0 is a geometric fact (squeeze theorem + areas on unit circle). By rewriting any trig limit into this form, you reduce it to this single known result.

### Worked Example Template
**Find:** lim_{x→0} sin(5x)/(2x)
- Step 1: 0/0 confirmed
- Step 2: Need sin(5x)/(5x)
- Step 3: Factor: (5/2) · sin(5x)/(5x)
- Step 4: Apply standard: sin(5x)/(5x) → 1
- Step 5: Result: **5/2**

### Micro-Diagnostic Template
- Steps 2-3: Rewrite sin(7x)/(4x) as (constant)·sin(7x)/(7x). What is the constant? **Answer: 7/4**
- Step 4: What is lim_{θ→0} sin(θ)/θ? **Answer: 1**
- Step 5: So lim_{x→0} sin(7x)/(4x) = ? **Answer: 7/4**

### Insight
Pattern: lim_{x→0} sin(ax)/(bx) = a/b. Always. On AP multiple choice, just read off the coefficients.

### Common Error
Writing sin(3x)/(5x) = sin(3)/5 · x/x. sin does NOT distribute over multiplication.

---

## 5. Limits at Infinity

### Classification
- **When to use**: Limit is x→∞ or x→-∞ (NOT a finite number). Function is a ratio of polynomials.
- **Does NOT apply if**: Limit is at a finite point.

### Method Recipe
1. Identify the highest power of x in the denominator.
2. Divide every term (top and bottom) by that power.
3. Evaluate: 1/xⁿ → 0 as x→±∞ for any n > 0.
4. Simplify.

### Why It Works
Dividing by the highest power separates "dominant terms" (which survive) from "vanishing terms" (which go to zero). Only leading terms matter at infinity.

### Worked Example Template
**Find:** lim_{x→∞} (4x²+3)/(x²-2x+1)
- Step 1: Highest power: x²
- Step 2: Divide all terms: (4+3/x²)/(1-2/x+1/x²)
- Step 3: As x→∞: 3/x²→0, 2/x→0, 1/x²→0
- Step 4: Result: 4/1 = **4**. HA: y=4.

### Micro-Diagnostic Template
- Step 1: Highest power in denominator of (3x³+x)/(5x³-2x²+1)? **Answer: x³**
- Step 2: Divide by x³. Write the result. **Answer: (3+1/x²)/(5-2/x+1/x³)**
- Step 3: As x→∞, what does 1/x² approach? **Answer: 0**
- Step 4: So the limit is? **Answer: 3/5**

### Insight
Shortcut: If degrees equal → leading coefficient ratio. If top > bottom → ±∞. If top < bottom → 0.

### Common Error
Dividing only SOME terms by x². You must divide EVERY term in BOTH numerator and denominator.

---

## 6. Piecewise Continuity

### Classification
- **When to use**: Problem asks to find a value (like a or b) that makes a piecewise function continuous.
- **Does NOT apply if**: Function isn't piecewise, or you're just evaluating a limit.

### Method Recipe
1. Compute the left-hand limit at the boundary (use piece for x < boundary).
2. Compute the right-hand limit (use piece for x ≥ boundary).
3. Set left = right and solve for the unknown parameter.
4. Verify all three conditions: (i) f(a) defined, (ii) limit exists, (iii) they're equal.

### Why It Works
Continuity means no jump/hole/break. For piecewise functions, breaks only happen at boundaries. Making left limit = right limit = function value eliminates the break.

### Worked Example Template
**Given:** f(x) = {3x+1 if x<1; bx² if x≥1}. Find b for continuity at x=1.
- Step 1: Left limit: 3(1)+1 = 4
- Step 2: Right limit: b(1)² = b
- Step 3: b = 4
- Step 4: f(1) = 4(1)² = 4 = limit. ✓

### Micro-Diagnostic Template
- Step 1: Evaluate 3²+2. **Answer: 11**
- Step 2: If right piece is 5x-1, what is lim_{x→3⁺} (5x-1)? **Answer: 14**
- Step 3: If left limit = 14 and right limit = 2a-1, solve 2a-1=14. **Answer: a = 15/2 = 7.5**
- Step 4: Name the three conditions for continuity. **Answer: (1) f(c) defined, (2) limit exists, (3) limit = f(c)**

### Insight
On AP free-response, you get separate points for citing each of the three conditions. Even if algebra is right, skipping justification costs points.

### Common Error
Finding a=4 but not explaining WHY using the definition of continuity. Must cite all three conditions.

---

## 7. Intermediate Value Theorem

### Classification
- **When to use**: Problem says "show that a zero exists" or "show that f(c)=k for some c∈[a,b]."
- **Does NOT apply if**: Asked to FIND the zero exactly (use algebra).

### Method Recipe
1. State that f is continuous on [a,b] and explain why (usually: polynomial).
2. Compute f(a).
3. Compute f(b).
4. Check that the target value (often 0) is between f(a) and f(b).
5. Conclude: by IVT, there exists c∈(a,b) such that f(c) = target.

### Proof Scaffolding Template
Use this instead of a standard "Your Turn" for proof problems:
- "What you need to show": [statement]
- "Suggested approach": [theorem name + what you need]
- "Checkpoint 1": [first key fact to establish]
- "Checkpoint 2": [computation to perform]

### Why It Works
IVT says a continuous function can't "jump" over a value. If negative somewhere and positive elsewhere, it must pass through zero. Analogy: walking from below sea level to above — you must cross sea level.

### Micro-Diagnostic Template
- Diagnostic 1: Is g(x) = x⁴-2x continuous on [0,1]? Why? **Answer: Yes — polynomial, continuous everywhere.**
- Diagnostic 2: Compute g(0) and g(1). **Answer: g(0)=0, g(1)=-1**
- Diagnostic 3: Does g have a zero in [0,1]? Can you use IVT? **Answer: g(0)=0, so x=0 IS a zero. IVT not needed. (Trick — check endpoints first!)**
- Diagnostic 4: For h(x)=x²-5, compute h(2) and h(3). Does IVT guarantee a zero? **Answer: h(2)=-1<0, h(3)=4>0. Yes, by IVT.**

### Insight
IVT is an existence theorem — guarantees something exists but doesn't give the exact value. This is a philosophical shift from algebra.

### Common Error
Forgetting to state that f is continuous. IVT requires continuity. A discontinuous function CAN jump over zero. Always state: "f is a polynomial, hence continuous on [a,b]."

---

## 8. First-Order Separable ODE

### Classification
- **When to use**: ODE can be written as g(y)dy = f(x)dx after separating variables.
- **Does NOT apply if**: Variables cannot be separated (try linear or exact methods).

### Method Recipe
1. Rewrite in the form dy/dx = f(x)·g(y) or dy/dx = f(x)/h(y).
2. Separate: h(y)dy = f(x)dx.
3. Integrate both sides.
4. Solve for y (if possible) and include +C.
5. Apply initial condition (if given) to find C.

### Why It Works
If variables separate, each side depends on only one variable, so each can be integrated independently.

### Worked Example Template
**Solve:** dy/dx = xy, y(0) = 3
- Step 1: dy/dx = x·y
- Step 2: (1/y)dy = x dx
- Step 3: ln|y| = x²/2 + C
- Step 4: y = Ae^{x²/2}
- Step 5: y(0) = A = 3, so y = 3e^{x²/2}

### Micro-Diagnostic Template
- Step 1-2: Separate dy/dx = x²y³. **Answer: y⁻³dy = x²dx**
- Step 3: Integrate ∫y⁻³dy. **Answer: -1/(2y²)**
- Step 3: Integrate ∫x²dx. **Answer: x³/3 + C**

### Insight
Always check: does the separation assume y≠0? If so, y=0 might be an additional (singular) solution.

### Common Error
Forgetting the constant of integration. Every indefinite integral needs +C.

---

## 9. First-Order Linear ODE

### Classification
- **When to use**: ODE can be written as dy/dx + P(x)y = Q(x).
- **Does NOT apply if**: ODE is separable (simpler method) or not linear in y.

### Method Recipe
1. Write in standard form: y' + P(x)y = Q(x).
2. Compute integrating factor: μ(x) = e^{∫P(x)dx}.
3. Multiply both sides by μ(x).
4. Recognize left side as d/dx[μ(x)·y].
5. Integrate both sides.
6. Solve for y.

### Why It Works
The integrating factor μ(x) is constructed so that μy' + μPy becomes the derivative of μy via the product rule, collapsing the left side into a single derivative.

### Worked Example Template
**Solve:** y' + 2y = e^{-x}
- Step 1: Standard form: P(x)=2, Q(x)=e^{-x}
- Step 2: μ = e^{2x}
- Step 3: e^{2x}y' + 2e^{2x}y = e^{x}
- Step 4: d/dx[e^{2x}y] = e^{x}
- Step 5: e^{2x}y = e^{x} + C
- Step 6: y = e^{-x} + Ce^{-2x}

### Micro-Diagnostic Template
- Step 1: Write xy' + 3y = x² in standard form y' + P(x)y = Q(x). **Answer: y' + (3/x)y = x, so P(x)=3/x**
- Step 2: Compute e^{∫3/x dx}. **Answer: e^{3ln|x|} = x³**
- Step 4: What is d/dx[x³y]? **Answer: x³y' + 3x²y (product rule)**

### Insight
The integrating factor technique works for ANY first-order linear ODE. It's the universal tool for this class.

### Common Error
Forgetting to put the ODE in standard form first. If the coefficient of y' isn't 1, divide through before identifying P(x).

---

## 10. Exact Equations

### Classification
- **When to use**: ODE is M(x,y)dx + N(x,y)dy = 0 AND ∂M/∂y = ∂N/∂x.
- **Does NOT apply if**: Partial derivatives don't match (may need integrating factor to make exact).

### Method Recipe
1. Write as Mdx + Ndy = 0.
2. Check: ∂M/∂y = ∂N/∂x?
3. Integrate M with respect to x: F(x,y) = ∫M dx + g(y).
4. Differentiate F with respect to y and set equal to N to find g'(y).
5. Integrate g'(y) to get g(y).
6. Solution: F(x,y) = C.

### Why It Works
If ∂M/∂y = ∂N/∂x, then there exists a potential function F where ∂F/∂x = M and ∂F/∂y = N. The solution curves are level curves of F.

### Worked Example Template
**Solve:** (2xy + 3)dx + (x² + 4y)dy = 0
- Step 1: M = 2xy+3, N = x²+4y
- Step 2: ∂M/∂y = 2x, ∂N/∂x = 2x. Equal ✓
- Step 3: F = ∫(2xy+3)dx = x²y + 3x + g(y)
- Step 4: ∂F/∂y = x² + g'(y) = x² + 4y → g'(y) = 4y
- Step 5: g(y) = 2y²
- Step 6: **x²y + 3x + 2y² = C**

### Micro-Diagnostic Template
- Step 2: If M = 3x²y and N = x³+2y, compute ∂M/∂y and ∂N/∂x. Is it exact? **Answer: ∂M/∂y = 3x², ∂N/∂x = 3x². Yes, exact.**
- Step 3: Compute ∫(3x²y)dx. **Answer: x³y + g(y)**

### Insight
Exact equations are connected to conservative vector fields in multivariable calc. The potential function F is the same concept.

### Common Error
Checking ∂M/∂x = ∂N/∂y instead of ∂M/∂y = ∂N/∂x. The cross-partial condition crosses the variables.

---

## 11. Second-Order Constant Coefficient (Homogeneous)

### Classification
- **When to use**: ay'' + by' + cy = 0 where a, b, c are constants.
- **Does NOT apply if**: Coefficients are functions of x, or right side is nonzero (need particular solution too).

### Method Recipe
1. Write characteristic equation: ar² + br + c = 0.
2. Solve for r using quadratic formula.
3. Three cases:
   - Two distinct real roots r₁, r₂: y = C₁e^{r₁x} + C₂e^{r₂x}
   - Repeated root r: y = C₁e^{rx} + C₂xe^{rx}
   - Complex roots α ± βi: y = e^{αx}(C₁cos(βx) + C₂sin(βx))
4. Apply initial conditions (if given).

### Why It Works
The ansatz y = e^{rx} reduces the ODE to an algebraic equation. The three cases cover all possible root types of a quadratic.

### Worked Example Template
**Solve:** y'' - 5y' + 6y = 0
- Step 1: r² - 5r + 6 = 0
- Step 2: (r-2)(r-3) = 0, r = 2, 3
- Step 3: **y = C₁e^{2x} + C₂e^{3x}**

### Micro-Diagnostic Template
- Step 1: Write the characteristic equation for y'' + 4y' + 4y = 0. **Answer: r² + 4r + 4 = 0**
- Step 2: Factor. **Answer: (r+2)² = 0, r = -2 (repeated)**
- Step 3: Which case? Write general solution. **Answer: Repeated root. y = C₁e^{-2x} + C₂xe^{-2x}**

### Insight
The discriminant b²-4ac tells you the case immediately: positive → two real, zero → repeated, negative → complex.

### Common Error
For repeated roots, writing y = C₁e^{rx} + C₂e^{rx} = (C₁+C₂)e^{rx} — this gives only ONE arbitrary constant. The second solution is xe^{rx}, not another e^{rx}.

---

## 12. Variation of Parameters

### Classification
- **When to use**: ay'' + by' + cy = g(x) where g(x) ≠ 0, and undetermined coefficients won't work (g(x) involves sec, csc, tan, ln, 1/x, etc.).
- **Does NOT apply if**: g(x) is a polynomial, exponential, sine, or cosine (use undetermined coefficients — simpler).

### Method Recipe
1. Solve the homogeneous equation to get y₁ and y₂.
2. Compute the Wronskian: W = y₁y₂' - y₂y₁'.
3. Compute u₁ = ∫(-y₂·g(x)/W)dx and u₂ = ∫(y₁·g(x)/W)dx.
4. Particular solution: yₚ = u₁y₁ + u₂y₂.
5. General solution: y = yₕ + yₚ.

### Why It Works
We assume the "constants" C₁ and C₂ in the homogeneous solution are actually functions u₁(x) and u₂(x). The Wronskian formula ensures these functions satisfy the original nonhomogeneous equation.

### Worked Example Template
**Solve:** y'' + y = sec(x)
- Step 1: Homogeneous: y'' + y = 0 → y₁ = cos(x), y₂ = sin(x)
- Step 2: W = cos·cos - sin·(-sin) = cos²x + sin²x = 1
- Step 3: u₁ = ∫(-sin(x)sec(x))dx = ∫(-tan(x))dx = ln|cos(x)|
- Step 3: u₂ = ∫(cos(x)sec(x))dx = ∫1 dx = x
- Step 4: yₚ = cos(x)ln|cos(x)| + x sin(x)
- Step 5: **y = C₁cos(x) + C₂sin(x) + cos(x)ln|cos(x)| + x sin(x)**

### Micro-Diagnostic Template
- Step 1: Solve y'' + 4y = 0. **Answer: y₁ = cos(2x), y₂ = sin(2x)**
- Step 2: Compute W for y₁=cos(2x), y₂=sin(2x). **Answer: 2cos²(2x)+2sin²(2x) = 2**

### Insight
Variation of parameters always works for nonhomogeneous equations, but the integrals can be messy. Use undetermined coefficients when possible — it's faster.

### Common Error
Forgetting to divide by the leading coefficient before applying the formula. If the equation is 2y'' + ... = g(x), you must first write y'' + ... = g(x)/2.

---

## Adding New Modules

When you encounter a method not listed here, create a new module following the exact structure above. Every module needs all seven components:

1. Classification Box (when to use / when not)
2. Method Box (numbered recipe + "why it works")
3. Worked Example (DIFFERENT problem, same method)
4. Micro-Diagnostic Exercises (tiny problems, different numbers, printed answers)
5. Insight Box (exam tip or future connection)
6. Common Error Box (specific mistake with strikethrough + correction)
7. For proof-based methods: Proof Scaffolding template instead of standard "Your Turn"

After validating a new module (used successfully in at least one study package), add it to this file for reuse.
