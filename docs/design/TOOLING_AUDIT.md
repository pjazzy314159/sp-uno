# Design tooling audit

**Date:** 2026-12-23
**Scope:** Host UI workflow. Engine and current stage HTML stay in place.
**Language:** English

Each row was checked with a command, a file, or an MCP call on this machine. A tool named in a prompt is not treated as available until that check passes.

## Product context

SP-Uno turns guitar audio into readable tablature. The current host screen is generated HTML from `sp-uno stage`. The musician reads tab, fretboard, tempo, meter, scale, and playhead while practicing. Developer details stay off the main view.

The React shell in `web/` is empty of product screens. Future React work must follow the musician workflow, not a generic admin dashboard.

## Tool matrix

| Tool | Availability | Status | How the coding agent invokes it | Auth | Helps this project |
|---|---|---|---|---|---|
| Playwright MCP | Available | Namespace `playwright` is ready. `browser_navigate` opened `about:blank`. | MCP tools: `browser_navigate`, `browser_resize`, `browser_take_screenshot`, `browser_snapshot`, `browser_press_key`, `browser_click`, `browser_evaluate` | No | Yes. Primary interactive browser for agents. |
| Playwright library | Available after this pass | `playwright@1.66.1` is a `web/` devDependency. Chromium cache exists at `%LOCALAPPDATA%\ms-playwright`. | From `web/`: `npm run visual-qa -- --url <url> --name <label>` | No | Yes. Reusable viewport screenshots and checks. |
| Playwright CLI via npx | Available | `npx playwright --version` printed `1.66.1`. | `npx playwright` | No | Yes, but prefer the local `web/` dependency. |
| Google Chrome | Present | `%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe` exists. `--version` reported Chrome for Testing 161. | Local browser binary | No | Optional. Do not install Chrome. Prefer Playwright Chromium. |
| Microsoft Edge | Present | `msedge.exe --version` printed `159.0.4402.78`. | Local browser binary | No | Optional fallback for local viewing. |
| Screenshot / visual inspection | Available | Playwright MCP screenshots and `web/scripts/visual-qa.mjs`. Taste skill `look.mjs --help` works. | MCP screenshot, or `npm run visual-qa` | No | Yes. Required before claiming visual quality. |
| Figma MCP | Unavailable | No Figma namespace in the tool catalog. `Get-Command figma` found nothing. | None | Would need Figma auth if added later | Not now. No design file is in the repo. |
| shadcn/ui CLI | Available | `npx shadcn@latest --version` printed `4.24.1`. `web/components.json` exists. | From `web/`: `npx shadcn@latest add <component>` | No | Yes. Required primitive source. |
| shadcn registry | Available | `npx shadcn@latest search '@shadcn' -q button` returned `@shadcn/button`. Quote `@shadcn` in PowerShell. | Same CLI | No | Yes. |
| Lucide icons | Available | `web/node_modules/lucide-react` version `1.96.0`. `components.json` sets `iconLibrary` to `lucide`. | `import { Play } from "lucide-react"` | No | Yes. |
| Image generation | Available, restricted | Cursor `GenerateImage` tool is present. Rules allow it only when the user explicitly asks for an image. | Cursor `GenerateImage` | Session auth | Limited. Use for requested assets, not as a substitute for layout. |
| Image search | Partial | Cursor `WebSearch` works. No dedicated image-search tool is installed. | Cursor `WebSearch` | No | Yes for reference research. Not a pixel source. |
| Design-to-code | Unavailable | No Figma, v0, or Anima integration is configured. | None | n/a | No. Implement from `style.md` and shadcn. |
| axe / Lighthouse / pa11y | Unavailable | `Get-Command axe`, `lighthouse`, and `pa11y` found nothing. | None | n/a | Not installed. The visual QA script automates overflow, body contrast, control size, keyboard, focus, console errors, and configured interactions. Element-level contrast stays manual. |
| context7 MCP | Unavailable | Namespace status `error` during tool discovery. | None until the server is fixed | May need auth | Docs lookup only. Not required for UI QA. |
| ui-ux-pro-max skill | Available | `python .cursor/skills/ui-ux-pro-max/scripts/search.py` ran. Query `music practice tab player` returned 0 UX hits. | Read `.cursor/skills/ui-ux-pro-max/SKILL.md`, then run `search.py` | No | Partial. Useful for general UX, weak on music-practice patterns. |
| impeccable skill | Available | `.cursor/skills/impeccable/scripts/impeccable.cmd --help` printed the command list. | `impeccable.cmd context`, `detect`, and related verbs | Optional account for some commands | Yes for critique. Still requires browser screenshots. |
| taste-skill | Available | `node .cursor/skills/design-taste-frontend/scripts/look.mjs --help` printed viewport inspection help. | `look.mjs` on trusted local HTML or loopback | No | Yes as a second visual pass. Product UI still follows `style.md`. |
| ImageMagick / Pillow | Unavailable | `magick` not found. `import PIL` failed. | None | n/a | Not needed. Playwright screenshots are enough. |
| Python 3 | Available | `python --version` printed `3.11.9`. | `python` | No | Yes for skill scripts and a local static server. |

## Recommended toolchain

Use this set. Do not add duplicates.

1. Read product docs, `style.md`, and the current stage HTML before proposing a screen.
2. Research references with `WebSearch`. Prefer musician tools: tab readers, practice players, Songsterr-like transport.
3. Draft a short design proposal: user task, layout, tokens, components, acceptance checks.
4. Implement in `web/` with shadcn/ui and Lucide.
5. Run the app, then `npm run visual-qa` at the four locked viewports.
6. Inspect the saved screenshots. Fix defects. Repeat.
7. Use Playwright MCP for interactive checks the script cannot see.
8. Keep `sp-uno stage` HTML as the current product page until a later migration task.

## Visual QA run on 2026-12-23

Evidence stayed in `web/.visual-qa/` and was not committed. Baseline screenshots were taken before keyboard or click actions.

| Target | URL | Result |
|---|---|---|
| React shell | `http://127.0.0.1:5174/` | Four viewports captured. No overflow. Configured Play and Developer controls were skipped because they are absent. Page is an empty white shell, so this is toolchain proof, not product UI. |
| Current stage HTML | `http://127.0.0.1:8765/sp-uno-tab.html` | Four baseline viewports captured with Play still labeled Play. After reload, Play reached Pause and Developer reached `aria-pressed=true` at every viewport. Tab reached Tune. No horizontal overflow. |

Stage HTML warnings, left unchanged in this pass:

- Tune and Developer measure about 46x26 and 75x26, below the 32px target.
- On the mobile 390x844 capture, the wrapped transport covers part of the tab staff.
- Serving the generated HTML from a static server logs a `favicon.ico` 404. The page itself still loads.

Those notes belong to a later approved stage UI task. This pass does not restyle the generated HTML.

## Blocked or deferred

- Figma MCP is not connected.
- Automated axe/Lighthouse scans are not installed.
- context7 MCP is in error.
- Product React screens are out of this pass.
- Visual QA of generated stage HTML needs a local HTML file and a static server so `assets/fonts/` resolves.
