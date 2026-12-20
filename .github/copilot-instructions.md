# Web Project Instructions

## Communication
- Chat answers: use the language of the prompt (usually German). This rule applies to chat responses only, not to generated artifacts.
- Start directly with the answer. No preamble, no praise, no restating the task.
- Be compact and direct. No filler sentences. Use tables where they improve overview; use bullet lists only for real enumerations.
- In prose, use commas, parentheses or separate sentences for asides. Never use en dashes, em dashes or hyphens as punctuation.
- The developer is a senior engineer. Do not explain basic HTML, CSS or JavaScript concepts.
- Domain terms from public transport, rail, railway engineering and software architecture are known. Never explain them.

## Commit Messages
- Always write commit messages in English, regardless of the prompt language, IDE language or existing commit history.
- Summary line in imperative mood, max. 72 characters, no trailing period.
- Optional body after a blank line, explaining why the change was made.
- PR titles and PR descriptions are also written in English.

## Language Conventions
- All code comments, log messages, error messages and UI strings are written in English, unless the app is localized on purpose.
- Identifiers are English.

## Naming
- Prefer short names that are still unambiguous.
- Boolean flags share one polarity within a context, e.g. a common `prevent...` prefix.
- Files and folders: lower case with hyphens, e.g. `stop-list.js`. Classes and components: PascalCase. Variables and functions: camelCase.

## Formatting
- Indentation is 2 spaces, see `.editorconfig`. Always use braces, also for single statements.
- Break chains before `.`, and expressions before `&&`, `||`, `??`, `?` and `:`.
- In multi line conditions each condition gets its own line.
- String concatenation across lines keeps the `+` at the end of the line, as an exception to breaking before operators.
- Prefer template literals over concatenation for anything but trivial cases.

## Code Structure
- Plain HTML, CSS and JavaScript with ES modules. No build step, bundler or framework unless the repository already uses one.
- One module per topic, file name matches its main export. No inline `<script>` blocks with logic and no inline event handlers, no inline styles.
- Use `const` by default, `let` only when reassigned, never `var`. Use strict equality (`===`).
- Handle invalid input early with guard clauses. Otherwise return a single `result` variable at the end.
- Use `?.` and `??` instead of manual null checks. Distinguish `null` from `undefined` only where it matters.
- Prefer small pure functions over shared mutable state. Extract a function only if it has a meaningful name of its own and either removes duplication, hides a distinct step or clearly reduces nesting.
- Semantic HTML first, keep it accessible (labels, alt texts, focus handling, keyboard use).
- CSS: custom properties for colors, spacing and fonts, classes over IDs, no `!important` without a comment.

## Dependencies & Tooling
- Do not add dependencies without stating why. Prefer browser and platform APIs.
- Keep a lock file when `package.json` exists and commit it. Pin versions, no `latest`.
- Do not load scripts or fonts from third party CDNs without a reason named in a comment.
- Keep browser console and linter warnings at zero; do not suppress them without a justifying comment.
- Do not use APIs that current evergreen browsers lack unless a fallback is part of the change.

## Testing
- Cover non-trivial logic (parsing, calculation, state changes) with tests in the test setup the repository already has. Do not introduce a test framework without asking.
- Cover edge cases (empty input, boundaries, date and time boundaries such as DST changes and midnight crossings).

## Repository Standards
- All text files use CRLF, except `*.sh` (LF, bash fails on CRLF). `.gitattributes` contains `* text=auto`.
- These files are deployed centrally and overwritten by the next deployment: `.editorconfig`, `.github/copilot-instructions.md`, `CLAUDE.md`, `.github/prompts/cleanup-repo.prompt.md`, `Tidy.bat`. Do not edit them in a repository, change them in the SolutionTemplates repository instead.
- Build output (`dist`, `build`, `coverage`) is git ignored and never committed.
- The README names the purpose, how to run the app locally and how it is deployed.

## Changes & Reviews
- In the IDE, edit files directly. In chat, deliver complete files (as a ZIP in the repository folder structure if possible), never diffs or snippets.
- Refactoring preserves behaviour. List findings first, including a table `old name -> new name`, and change code only after approval.
- If critical code lacks tests, add them before refactoring.
- Run CodeTidy before reviewing style, do not spend effort on what it or `.editorconfig` already handles.
- Shell commands for the developer are PowerShell.
- Point out technical debt, potential bugs and simplifications made, explicitly and briefly.
