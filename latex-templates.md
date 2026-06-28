# LaTeX Templates

Color palettes, document preambles, tcolorbox styling, and formatting specs for the three artifacts.

## Table of Contents

1. [Study Guide Template](#study-guide-template)
2. [Solutions Manual Template](#solutions-manual-template)
3. [Answer Sheet Template](#answer-sheet-template)
4. [TikZ Flowchart Template](#tikz-flowchart-template)
5. [Common Patterns](#common-patterns)

---

## Study Guide Template

### Color Palette (Blue/Teal Theme)

```latex
\definecolor{methodbg}{HTML}{E8F4F8}      % Light blue — Method boxes
\definecolor{hintbg}{HTML}{FFF8E1}         % Light yellow — Hint boxes
\definecolor{insightbg}{HTML}{E8F5E9}      % Light green — Insight boxes
\definecolor{errorbg}{HTML}{FFEBEE}        % Light red — Common Error boxes
\definecolor{classifybg}{HTML}{F3E5F5}     % Light purple — Classification boxes
\definecolor{gapbg}{HTML}{E3F2FD}          % Light blue — "Find Your Gap" boxes
\definecolor{proofbg}{HTML}{FFF3E0}        % Light orange — Worked Example & Proof boxes
```

### Preamble

```latex
\documentclass[12pt]{article}
\usepackage[margin=1in]{geometry}
\usepackage{amsmath}
\usepackage{amssymb}
\usepackage[breakable,skins]{tcolorbox}
\usepackage{tikz}
\usetikzlibrary{shapes,arrows.meta,positioning}
\usepackage{xcolor}
\usepackage{enumitem}
\usepackage{fancyhdr}
\usepackage{lastpage}
\usepackage{hyperref}
\usepackage{titlesec}

% Header/Footer
\pagestyle{fancy}
\fancyhf{}
\lhead{HW [N] Study Guide}
\rhead{[Course Name]}
\cfoot{Page \thepage{} of \pageref{LastPage}}
\renewcommand{\headrulewidth}{0.4pt}
\renewcommand{\footrulewidth}{0.4pt}

% Section styling
\titleformat{\section}{\Large\bfseries\color{blue!70!black}}{}{0em}{}
\titleformat{\subsection}{\large\bfseries}{}{0em}{}

\hypersetup{colorlinks=true, linkcolor=blue, urlcolor=blue}
```

### Box Styles

```latex
% Classification Box
\begin{tcolorbox}[colback=classifybg, colframe=blue!50!black, title=\textbf{Classification}]
\textbf{When to use:} [conditions]
\textbf{Does NOT apply if:} [exclusions]
\end{tcolorbox}

% Method Box
\begin{tcolorbox}[colback=methodbg, colframe=blue!40!black, title=\textbf{Method}]
\textbf{Recipe:}
\begin{enumerate}[leftmargin=*]
\item [step]
\end{enumerate}
\textbf{Why it works:} [explanation]
\end{tcolorbox}

% Worked Example
\begin{tcolorbox}[colback=proofbg, colframe=orange!50!black, title=\textbf{Worked Example}]
\textbf{Find:} [problem statement]
\textbf{Step N:} [step]
\end{tcolorbox}

% Hint Boxes (progressive, one per hint)
\begin{tcolorbox}[colback=hintbg, colframe=orange!40!black, title=Hint N]
[structural hint — no answers]
\end{tcolorbox}

% Find Your Gap (Micro-Diagnostics)
\begin{tcolorbox}[colback=gapbg, colframe=blue!50!black, title=\textbf{Find Your Gap --- [Method Name]}]
\textbf{Step N Diagnostic:} [tiny problem]
\begin{center}
\fcolorbox{gray}{white!90!gray}{\begin{minipage}{0.5\textwidth}
\vspace{0.1cm}
[printed answer]
\vspace{0.1cm}
\end{minipage}}
\end{center}
\end{tcolorbox}

% Insight Box
\begin{tcolorbox}[colback=insightbg, colframe=green!50!black, title=\textbf{Insight}]
[exam tip or connection]
\end{tcolorbox}

% Common Error Box
\begin{tcolorbox}[colback=errorbg, colframe=red!50!black, title=\textbf{Common Error}]
\textbf{Wrong:} ``[wrong approach]'' \sout{(incorrect)}
\textbf{Correct:} [correct approach]
[memory aid]
\end{tcolorbox}

% Proof Scaffolding (for proof-based problems)
\begin{tcolorbox}[colback=proofbg, colframe=orange!50!black, title=\textbf{Proof Scaffolding}]
\textbf{What you need to show:} [goal]
\textbf{Suggested approach:} [theorem + requirements]
\textbf{Checkpoint 1:} [first fact]
\textbf{Checkpoint 2:} [computation]
\end{tcolorbox}
```

### Page 1: How to Use This Guide

```latex
\begin{tcolorbox}[colback=classifybg,colframe=blue!50!black,title=\textbf{How to Use This Guide}]

\subsection*{Problem-to-Method Mapping Table}
\begin{center}
\begin{tabular}{|c|c|l|}
\hline
\textbf{Problem} & \textbf{Method} & \textbf{When to Use} \\
\hline
[N] & [Method (§M)] & [brief condition] \\
\hline
\end{tabular}
\end{center}

\subsection*{Step-by-Step Instructions}
\begin{enumerate}[leftmargin=*]
\item \textbf{Read the problem.} Identify type from table.
\item \textbf{Consult matching section.} Each has example, hints, diagnostic.
\item \textbf{Complete ``Your Turn.''}  Check hints if stuck.
\item \textbf{Do ``Find Your Gap'' exercises.} Tiny problems with answers. If wrong, that's your gap.
\item \textbf{Review Insight and Common Error.} Often on exams.
\end{enumerate}

\textbf{Timeline:} Expect 20--30 minutes per section. Total: [estimate] hours.
\end{tcolorbox}
```

---

## Solutions Manual Template

### Color Palette (Cream/Parchment Theme)

```latex
\definecolor{pagebg}{HTML}{FFF8F0}         % Cream page background
\definecolor{stepbox}{HTML}{FAF0E6}        % Light beige — problem boxes
\definecolor{insightgreen}{HTML}{1B5E20}   % Dark green text
\definecolor{insightlightgreen}{HTML}{E8F5E9} % Light green background
\definecolor{errorred}{HTML}{B71C1C}       % Dark red text
\definecolor{errorlightred}{HTML}{FFEBEE}  % Light red background
\definecolor{verifblue}{HTML}{0277BD}      % Blue text
\definecolor{verifbluelite}{HTML}{E1F5FE}  % Light blue background
```

### Preamble

```latex
\documentclass[12pt]{article}
\usepackage{amsmath}
\usepackage{amssymb}
\usepackage{amsthm}
\usepackage[breakable, skins]{tcolorbox}
\usepackage{xcolor}
\usepackage{geometry}
\usepackage{enumitem}
\usepackage{fancyhdr}
\usepackage{lastpage}

\geometry{margin=1in}
\pagecolor{pagebg}

\pagestyle{fancy}
\fancyhf{}
\lhead{Math: [Course Name]}
\rhead{Homework [N] Solutions}
\cfoot{Page \thepage\ of \pageref{LastPage}}
\renewcommand{\headrulewidth}{0.4pt}

\newcommand{\problem}[1]{\section*{Problem #1}}
\newcommand{\method}[1]{\textbf{Method:} #1}
\newcommand{\step}[1]{\textbf{Step #1:}}
```

### Per-Problem Structure

```latex
\problem{N: [Short Title]}

\begin{tcolorbox}[colback=stepbox, colframe=black, boxrule=1pt, title=Problem Statement, fonttitle=\bfseries]
[exact problem text in LaTeX]
\end{tcolorbox}

\method{[method name and brief justification]}

\step{1} [work]
\step{2} [work]
...

\textbf{Final Answer:}
\[ \boxed{[answer]} \]

\textbf{Verification:} [alternative check]

\begin{tcolorbox}[colback=insightlightgreen, colframe=insightgreen, boxrule=1.5pt, title=Insight, fonttitle=\bfseries\color{insightgreen}]
[insight text]
\end{tcolorbox}

\begin{tcolorbox}[colback=errorlightred, colframe=errorred, boxrule=1.5pt, title=Common Error, fonttitle=\bfseries\color{errorred}]
[error with correction]
\end{tcolorbox}
```

---

## Answer Sheet Template

### Structure

```latex
\documentclass[12pt]{article}
\usepackage[margin=1in]{geometry}
\usepackage{xcolor}
\usepackage{array}
\usepackage{fancyhdr}
\usepackage{amsmath}

\definecolor{pagebg}{HTML}{FFF8F0}
\pagecolor{pagebg}

\pagestyle{fancy}
\fancyhf{}
\lhead{[Course Name]}
\rhead{HW [N] — Quick Check}
\renewcommand{\headrulewidth}{0.4pt}

\begin{document}

\begin{center}
{\Large \textbf{Homework [N] — Answer Sheet}} \\[6pt]
{\normalsize [Course] \quad $\cdot$ \quad [Instructor] \quad $\cdot$ \quad [Term]}
\end{center}

\vspace{1cm}

\begin{center}
\renewcommand{\arraystretch}{1.8}
\begin{tabular}{|c|>{\centering\arraybackslash}p{4in}|}
\hline
\textbf{Problem} & \textbf{Final Answer} \\
\hline
1a & $[answer]$ \\
\hline
...
\end{tabular}
\end{center}

\end{document}
```

---

## TikZ Flowchart Template

Use a vertical layout with wide spacing. Keep diamond text SHORT (≤ 5 words).

```latex
\begin{tikzpicture}[
  node distance=2.5cm and 3cm,
  every node/.style={font=\small},
  decision/.style={diamond, draw, fill=classifybg, aspect=2.5,
    inner sep=5pt, text width=2.5cm, text centered},
  startstop/.style={rounded rectangle, draw, fill=gapbg,
    minimum width=3cm, text width=3cm, text centered},
  endpoint/.style={rounded rectangle, draw, fill=gapbg,
    minimum width=2.5cm, text width=2.5cm, text centered},
  arrow/.style={->,line width=1.5pt,color=blue!70!black}
]

\node[startstop] (start) {Start: Your Problem};

\node[decision] (d1) [below=of start] {First test?};
\draw[arrow] (start) -- (d1);

\node[endpoint] (e1) [left=of d1, xshift=-2cm] {§N Method};
\draw[arrow] (d1.west) -- (e1) node[midway, above, font=\tiny] {YES};

\node[decision] (d2) [right=of d1, xshift=2cm] {Second test?};
\draw[arrow] (d1.east) -- (d2) node[midway, above, font=\tiny] {NO};

% Continue branching pattern...

\end{tikzpicture}
```

### Flowchart Design Rules
- Diamond text: ≤ 5 words (e.g., "Direct sub works?" not "Does direct substitution give a finite number?")
- Node distance: at least 2.5cm vertical, 3cm horizontal
- Endpoint labels: reference section numbers (§1, §2, etc.)
- Edge labels: YES/NO in `\tiny` font
- Maximum depth: 4-5 decisions before reaching an endpoint
- For assignments with many methods: split into sub-flowcharts by problem type if needed

---

## Common Patterns

### Strikethrough for Errors
Use `\usepackage{ulem}` and `\sout{text}` for strikethrough in Common Error boxes.

### Boxed Answers
Always use `\boxed{answer}` for final answers in the Solutions Manual.

### Math Display
Use `\displaystyle` prefix in inline fractions: `$\displaystyle \frac{a}{b}$`
Use `\[...\]` for display math (not `$$...$$`).

### Multi-Part Problems
Use `\begin{enumerate}[label=(\alph*)]` for sub-parts.

### Page Breaks
- Study Guide: `\newpage` after flowchart and after each method section
- Solutions Manual: `\noindent\rule{\textwidth}{0.3pt}` between problems, `\newpage` for long problems
- Answer Sheet: single page (no breaks)

### Compilation
Run `pdflatex` twice (for page number references):
```bash
pdflatex -interaction=nonstopmode file.tex && pdflatex -interaction=nonstopmode file.tex
```

Required packages (all in standard TeX Live):
article, amsmath, amssymb, amsthm, tcolorbox (breakable,skins), tikz (shapes,arrows.meta,positioning), xcolor, enumitem, fancyhdr, lastpage, hyperref, geometry, titlesec, ulem, array
