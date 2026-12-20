---
description: Align a web repository (html, css, js) with the common standards
---
# Cleanup Repository

Apply the rules of `.github/copilot-instructions.md`. Do not repeat them, check against them.

## Procedure
1. Determine the project type (plain html/js, or with `package.json` and a build step) and how the app is deployed.
2. Read all relevant files. If code arrives in several parts, wait for confirmation that it is complete.
3. List deviations as a compact table. Ask for decisions step by step before changing anything.
4. Step A: configuration and structure. Wait until the developer has tested and committed.
5. Step B: renaming and restructuring of code.
6. Changes to centrally deployed files go into the SolutionTemplates repository.
7. Never claim that the app works or that tests passed without having run them.

## Checklist
- [ ] `.editorconfig`, `.gitattributes` and `Tidy.bat` present, CodeTidy run
- [ ] No inline scripts, inline event handlers or inline styles
- [ ] ES modules, `const` and `let` only, strict equality
- [ ] No unused dependencies, lock file committed, no unpinned versions
- [ ] No third party CDN without a comment
- [ ] Build output git ignored
- [ ] Centrally deployed files up to date
- [ ] README names purpose, local run and deployment
- [ ] Script for renamed or obsolete files executed (`Remove-Item -Force`)
