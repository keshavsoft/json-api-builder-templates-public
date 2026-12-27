# json-api-builder-templates-public

Create `public/` and compile declarative JSON HTML specs from [`json-api-builder-input`](https://www.npmjs.com/package/json-api-builder-input) into static HTML5 files using [`json-to-html-zero`](https://www.npmjs.com/package/json-to-html-zero).

Zero hardcoded page names and zero JSDOM — add a new JSON spec under `input.public` and this CLI discovers and compiles it automatically.

## Quick Start (`npx`)

```bash
cd my-hono-api

npx json-api-builder-templates-public            # compile all input.public specs into public/*.html
npx json-api-builder-templates-public create     # compile ONLY public/create.html
npx json-api-builder-templates-public help       # list available public specs from input
```

Flags: `--force` (overwrite existing HTML files), `--json` (machine-readable output), `help` / `-h` / `--help`.

## The Story (3 Clean Stages)

1. **`src/v1/discoverPublic/`** — recursively walks `input.public` (leaf nodes with `tagName` become `public/<key>.html`, supporting both flat specs like `create` and nested specs like `show/index`).
2. **`src/v1/renderPublic/`** — compiles each JSON spec in memory with `json-to-html-zero` (`<!doctype html>\n` + `returnString(spec, 0)`).
3. **`src/v1/writePublic/`** — creates `public/` (and any nested directories) and writes each HTML file safely (skipping existing files unless `--force` is passed).

## Programmatic Usage

```js
import { placePublicTemplates } from "json-api-builder-templates-public";

const result = placePublicTemplates({
    cwd: process.cwd(),
    target: "all", // or "create" or "show/index"
    force: false
});

console.log(result.created, result.skipped);
```

## Ecosystem

- [`json-api-builder-input`](https://www.npmjs.com/package/json-api-builder-input) — Versioned backend + `public` JSON specs (`v19+`)
- [`json-to-html-zero`](https://www.npmjs.com/package/json-to-html-zero) — Zero-dependency JSON → HTML5 compiler
- [`json-api-builder-init`](https://www.npmjs.com/package/json-api-builder-init) — Backend starter boilerplate (`v3+` excludes `public/`)
- [`json-api-builder-templates-app-crud`](https://www.npmjs.com/package/json-api-builder-templates-app-crud) — Place CRUD handlers
- [`js-hook-file`](https://www.npmjs.com/package/js-hook-file) — Pure AST wiring between `raka` and `poka` files

## License

MIT © [KeshavSoft](https://github.com/keshavsoft)
# json-api-builder-templates-public
