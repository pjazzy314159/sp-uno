# SP-Uno web

Host UI shell for SP-Uno. React, Vite, Tailwind CSS, Lucide, and shadcn/ui.

Read [`../style.md`](../style.md) and [`../docs/design/WORKFLOW.md`](../docs/design/WORKFLOW.md) before creating or editing a component.

The transcription engine stays in the Rust workspace. `sp-uno stage` still writes the current HTML page. This shell is the React Stage Practice UI. Open `?mock=1` for labeled mock data. A real session needs `sp-uno stage-web`. Tuning and capo changes post `/api/fingering`. Practice BPM changes WAV tempo with pitch preservation when the source BPM is known.

## Commands

From `web/`:

```text
npm install
npm run dev
npm run build
npm run lint
npm test
npm run visual-qa -- --url http://127.0.0.1:5173/ --name web-shell
```

`npm test` runs the stage unit tests and Chromium keyboard checks. The Chromium checks need a `stage-web` session. The default URL is `http://127.0.0.1:8788/`. Override it with `STAGE_WEB_URL`.

`npm run build` typechecks, then writes `dist/`. Visual QA writes baseline screenshots and `report.json` under `.visual-qa/`. Those files stay local. Interactions run only for controls listed in `visual-qa.config.json`, after the baseline capture.
