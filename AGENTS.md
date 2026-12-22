# Agent Instructions — SP-Uno

Signal-processing MVP: guitar audio → note events → tab (`PLAN_UNO.md`). Stack: Python (host + UNO Q Linux), embedded (STM32 optional later), fullstack UI when added.

---

## 1. Spec-first

- Before non-trivial code changes, add or update a spec under `docs/specs/` (copy `docs/specs/_TEMPLATE.md`).
- Break work into a short checklist in the spec; link the spec from the PR/commit message when applicable.
- Plans in repo root (`PLAN_*.md`) are product context — specs are implementation contracts.

---

## 2. Verify (mandatory after code changes)

Run what applies to the touched area:

| Area | Commands (from repo root) |
|------|-----------------------------|
| Python | `uv sync --extra dev` then `uv run ruff check .`, `uv run pyright`, `uv run pytest` |
| CMake / native | `cmake -B build -DCMAKE_EXPORT_COMPILE_COMMANDS=ON` then `cmake --build build` |
| PlatformIO / ESP-IDF | Export `compile_commands.json` (see §4) then confirm `clangd` indexes without errors |

Do not mark a task done if required checks fail. Report failures with logs.

---

## 3. DSP & embedded guardrails

- State **sample rate**, **frame/hop**, and **dtype** (fixed vs float) in specs and in code constants.
- Estimate **memory**: max buffer lengths, peak RAM on 2 GB UNO Q class targets when relevant.
- Serial / USB: timeouts, framing errors, and safe recovery (no unbounded retries).
- Prefer deterministic, testable pipelines on host before porting to device.
- No invention of licensing-sensitive sample audio paths; WAV fixtures only in `tests/fixtures/` when added.

---

## 4. Tooling & MCP (project)

- User MCP: `~/.cursor/mcp.json` (Context7, Playwright).
- Project MCP: `.cursor/mcp.json` (Filesystem, optional GitHub/Linear/SQLite/Postgres).
- Secrets: copy `.cursor/mcp.env.example` → `.cursor/mcp.env` (gitignored). Never commit tokens.
- **clangd**: requires `compile_commands.json` at repo root or path in `.clangd`:
  - CMake: `-DCMAKE_EXPORT_COMPILE_COMMANDS=ON`, symlink/copy `build/compile_commands.json`.
  - PlatformIO: `pio run -t compiledb`.
  - ESP-IDF: `idf.py build` then use project export or `CMAKE_EXPORT_COMPILE_COMMANDS`.

---

## 5. Commits

- One logical task per commit unless user asks otherwise.
- Do not push or amend unless explicitly requested.