# json-api-builder-templates-public

[![npm version](https://img.shields.io/npm/v/json-api-builder-templates-public.svg)](https://www.npmjs.com/package/json-api-builder-templates-public)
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

## Architecture (`src/v2/` · `1.1.0`)

1. **`src/v2/discoverPublic/`** — recursively walks `input.public`, classifying `.html` (`tagName`), `.js` (`type === "Program"`), and `.json` (arrays / `.json` keys).
2. **`src/v2/renderPublic/`** — renders `.html` via `json-to-html-zero`, `.js` via `estree-printer`, and `.json` via `JSON.stringify`.
3. **`src/v2/writePublic/`** — creates `public/` (and nested subfolders) and writes files safely (skips existing unless `--force`).

`src/v1/` is preserved untouched.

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

- [`json-api-builder-input`](https://www.npmjs.com/package/json-api-builder-input) — pure JSON backend + `public` specs (`v20+`)
- [`json-to-html-zero`](https://www.npmjs.com/package/json-to-html-zero) — zero-dependency JSON → HTML5 compiler
- [`estree-printer`](https://www.npmjs.com/package/estree-printer) — ESTree JSON → JavaScript printer
- [`json-api-builder-init`](https://www.npmjs.com/package/json-api-builder-init) — backend starter boilerplate (`v3+` excludes `public/`)
- [`json-api-builder-templates-app-crud`](https://www.npmjs.com/package/json-api-builder-templates-app-crud) — place CRUD handlers
- [`js-hook-file`](https://www.npmjs.com/package/js-hook-file) — pure AST wiring between `raka` and `poka` files

## License

MIT © [KeshavSoft](https://github.com/keshavsoft)
