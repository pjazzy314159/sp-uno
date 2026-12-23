# Spec: design tooling and visual QA

**Status:** Approved
**Related:** `docs/plans/PLAN_DESIGN_TOOLING.md`, task 38
**Updated:** 2026-12-23

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust engine stays.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- Keep the current `sp-uno stage` HTML page. Do not build product screens in this pass.

## 1. Goal

Prepare a design-first UI workflow and reusable browser checks. Success is documented tool availability, a written workflow, agent instructions, and visual QA that actually opens a browser.

## 2. Architecture and data flow

```mermaid
flowchart LR
  brief[UserTask] --> proposal[DesignProposal]
  proposal --> tokens[TokensAndComponents]
  tokens --> code[shadcnImplementation]
  code --> browser[BrowserQA]
  browser --> evidence[LocalScreenshots]
```

- Engine and stage HTML stay unchanged.
- `web/` remains the React shell.
- Visual evidence writes to `web/.visual-qa/`, which stays out of git.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| Desktop viewport | 1440 x 900 |
| Laptop viewport | 1280 x 800 |
| Tablet viewport | 768 x 1024 |
| Mobile viewport | 390 x 844 |
| QA output | `web/.visual-qa/` |

## 4. Edge cases

- A tool named in a prompt is unavailable until a command or MCP call proves it.
- Do not install Chrome, Figma, axe, or Lighthouse when Playwright and local skills already cover the job.
- An empty React shell can pass layout checks and still be unfinished product UI.
- Stage HTML is a local generated file. QA may open it. This pass does not restyle it.

## 5. Test plan

- [x] Tool audit records availability from real commands or MCP calls.
- [x] `web/` visual QA script captures the four viewports.
- [x] Automated checks cover overflow, body contrast, control dimensions, keyboard, focus, console errors, and configured interactions.
- [x] Spacing, alignment, visual hierarchy, and element-level contrast stay manual review.
- [x] Screenshots stay local and gitignored.
- [x] From `web/`: `npm run lint` and `npm run build`.

## 6. Checklist before code

- [x] Spec written before code.
- [x] Dependencies and toolchain named.
- [x] One logical commit.
