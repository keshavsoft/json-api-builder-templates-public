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

## `schema.json` (Optional, Auto-Detected)

Place a file named **`schema.json`** in your project root (`process.cwd()`) before running `npx json-api-builder-templates-public`. It is picked up automatically with **zero flags** and must be a JSON array of objects, each with a non-empty `"columnName"`:

```json
[
  { "columnName": "patientName" },
  { "columnName": "mobile" }
]
```

- When present, `schema.json` is written to `public/show/columns.json` and used to render the static `table.simple` header inside `public/show/index.html`.
- When absent, the CLI falls back to the default `show/columns.json` from `json-api-builder-input`.

## Architecture (`src/v3/` · `1.3.1`)

1. **`src/v3/discoverPublic/`** — recursively walks `input.public`, classifying `.html` (`tagName`), `.js` (`type === "Program"`), and `.json` (arrays / `.json` keys), and auto-loads `./schema.json` from the current folder if present (zero flags).
2. **`src/v3/renderPublic/`** — writes `./schema.json` (or fallback `columns.json`) to `public/show/columns.json`, builds static `table.simple` (`data: { columns, data: [] }`) via `json-renderers-run-instructions` inside `#table` of `show/index.html`, then compiles `.html` via `json-to-html-zero`, `.js` via `estree-printer`, and `.json` via `JSON.stringify`.
3. **`src/v3/writePublic/`** — creates `public/` (and nested subfolders) and writes files safely (skips existing unless `--force`).

`src/v1/` and `src/v2/` are preserved untouched.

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
