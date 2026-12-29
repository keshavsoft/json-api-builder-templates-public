# json-api-builder-templates-public

[![npm version](https://badge.fury.io/js/json-api-builder-templates-public.svg)](https://www.npmjs.com/package/json-api-builder-templates-public)
[![GitHub Pages](https://img.shields.io/badge/docs-GitHub%20Pages-0f52ba)](https://keshavsoft.github.io/json-api-builder-templates-public/)
[![GitHub](https://img.shields.io/badge/repo-GitHub-181717)](https://github.com/keshavsoft/json-api-builder-templates-public)

Create `public/` and compile pure JSON frontend assets from [`json-api-builder-input`](https://www.npmjs.com/package/json-api-builder-input) into static files:

- **`.html`** (DOM JSON specs) → [`json-to-html-zero`](https://www.npmjs.com/package/json-to-html-zero)
- **`.js`** (ESTree `Program` JSON) → [`estree-printer`](https://www.npmjs.com/package/estree-printer)
- **`.json`** (data JSON like `columns.json`) → `JSON.stringify`

Zero hardcoded filenames and zero JSDOM — add any JSON spec under `input.public` and this CLI discovers and emits it automatically.

---

## Quick Links

- **npm:** [https://www.npmjs.com/package/json-api-builder-templates-public](https://www.npmjs.com/package/json-api-builder-templates-public)
- **GitHub:** [https://github.com/keshavsoft/json-api-builder-templates-public](https://github.com/keshavsoft/json-api-builder-templates-public)
- **Docs (GitHub Pages):** [https://keshavsoft.github.io/json-api-builder-templates-public/](https://keshavsoft.github.io/json-api-builder-templates-public/)

---

## Quick Start (`npx`)

```bash
cd my-hono-api

npx json-api-builder-templates-public             # emit all public/* files
npx json-api-builder-templates-public create      # emit public/create.html
npx json-api-builder-templates-public show        # emit public/show/index.html, index.js, columns.json
npx json-api-builder-templates-public help        # list available assets from input
```

Flags: `--force` (overwrite existing files), `--json` (machine-readable output), `help` / `-h` / `--help`.

## `schemas/` (Multi-Table) &amp; `schema.json` (Single-Table)

Place one or more `.json` column arrays under **`./schemas/<table>.json`** (preferred) or a single **`./schema.json`** in `process.cwd()` — detected automatically with **zero flags**:

```json
[
  { "columnName": "patientName" },
  { "columnName": "mobile" }
]
```

- **Multi-table (`./schemas/*.json`):** emits `public/index.html` (table launcher) plus `public/<table>/{create.html, create.js, show/index.html, show/index.js, show/columns.json}` wired to `/<table>/create` and `/<table>/read`. Form submit JS lives in external `create.js` (avoiding HTML-escaped inline `<script>` tags).
- **Single-table (`./schema.json`):** writes `public/show/columns.json` and builds static `table.simple` headers inside `public/show/index.html`.
- **Fallback (neither present):** uses default `show/columns.json` from `json-api-builder-input`.

## Architecture (`src/v4/` · `1.4.1`)

1. **`src/v4/discoverPublic/`** — walks `input.public`, loads `./schemas/*.json` (or fallback `./schema.json`).
2. **`src/v4/renderPublic/`** — compiles `.html` via `json-to-html-zero`, rewrites `/read` → `/<table>/read` on cloned ESTree ASTs via `estree-printer`, injects static `table.simple` via `json-renderers-run-instructions`, and emits external `create.js` + `public/index.html`.
3. **`src/v4/writePublic/`** — creates `public/` folders and writes files safely (skips existing unless `--force`).

`src/v1/`–`src/v3/` are preserved untouched.

## Programmatic Usage

```javascript
import { placePublicTemplates } from "json-api-builder-templates-public";

const result = placePublicTemplates({
  cwd: process.cwd(),
  target: "show", // "all" | "create" | "show" | "show/index.html"
  force: false
});

console.log(result.created, result.skipped);
```

## Ecosystem

- [`json-api-builder-input`](https://www.npmjs.com/package/json-api-builder-input) — pure JSON backend + `public` specs (`v21+`)
- [`json-renderers-run-instructions`](https://www.npmjs.com/package/json-renderers-run-instructions) — builds static `table.simple` (empty `<tbody>`) at scaffold time and `table.bodyOnlyNoBase` rows at runtime
- [`json-to-html-zero`](https://www.npmjs.com/package/json-to-html-zero) — zero-dependency JSON → HTML5 compiler
- [`estree-printer`](https://www.npmjs.com/package/estree-printer) — ESTree JSON → JavaScript printer
- [`json-api-builder-init`](https://www.npmjs.com/package/json-api-builder-init) — backend starter boilerplate (`v3+` excludes `public/`)
- [`json-api-builder-templates-app-crud`](https://www.npmjs.com/package/json-api-builder-templates-app-crud) — place CRUD handlers
- [`js-hook-file`](https://www.npmjs.com/package/js-hook-file) — pure AST wiring between `raka` and `poka` files

## License

MIT © [KeshavSoft](https://github.com/keshavsoft)
