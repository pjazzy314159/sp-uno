# SP-Uno web

Host UI shell for SP-Uno. React, Vite, Tailwind CSS, Lucide, and shadcn/ui.

Read [`../style.md`](../style.md) before creating or editing a component.

The transcription engine stays in the Rust workspace. `sp-uno stage` still writes the current HTML page. Product screens are not in this shell yet.

## Commands

From `web/`:

```text
npm install
npm run dev
npm run build
npm run lint
```

`npm run build` typechecks, then writes `dist/`.
