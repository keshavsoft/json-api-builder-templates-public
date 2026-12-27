import fs from "node:fs";
import path from "node:path";
import input from "json-api-builder-input";

const KNOWN_EXTENSIONS = new Set([".html", ".js", ".json"]);

function hasKnownExtension(key) {
    for (const ext of KNOWN_EXTENSIONS) {
        if (key.endsWith(ext)) return true;
    }
    return false;
}

function isHtmlSpec(value) {
    return Boolean(value && typeof value === "object" && !Array.isArray(value) && typeof value.tagName === "string");
}

function isEstreeProgram(value) {
    return Boolean(value && typeof value === "object" && !Array.isArray(value) && value.type === "Program");
}

function classifyAsset(key, value) {
    if (key.endsWith(".html") || isHtmlSpec(value)) return { kind: "html", ext: ".html" };
    if (key.endsWith(".js") || isEstreeProgram(value)) return { kind: "js", ext: ".js" };
    if (key.endsWith(".json") || Array.isArray(value)) return { kind: "json", ext: ".json" };
    return null;
}

function isPlainFolder(key, value) {
    return Boolean(
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        !hasKnownExtension(key) &&
        !isHtmlSpec(value) &&
        !isEstreeProgram(value)
    );
}

function collectAssets(tree, prefix = [], acc = []) {
    if (!tree || typeof tree !== "object") return acc;

    for (const [key, value] of Object.entries(tree)) {
        const parts = [...prefix, key];

        if (isPlainFolder(key, value)) {
            collectAssets(value, parts, acc);
            continue;
        }

        const classified = classifyAsset(key, value);
        if (!classified) continue;

        const rawPath = parts.join("/");
        const logicalKey = hasKnownExtension(key) ? rawPath : `${rawPath}${classified.ext}`;
        acc.push({
            key: logicalKey,
            targetPath: `public/${logicalKey}`,
            kind: classified.kind,
            spec: value
        });
    }

    return acc;
}

function readLocalSchema(cwd) {
    const schemaFile = path.resolve(cwd, "schema.json");
    if (!fs.existsSync(schemaFile)) {
        return { schema: null, schemaPath: null };
    }

    const parsed = JSON.parse(fs.readFileSync(schemaFile, "utf8"));
    if (!Array.isArray(parsed)) {
        throw new Error("schema.json must be a JSON array of column objects (each with a non-empty columnName).");
    }

    for (const [index, col] of parsed.entries()) {
        if (!col || typeof col !== "object" || typeof col.columnName !== "string" || !col.columnName.trim()) {
            throw new Error(`schema.json entry at index ${index} must be an object with a non-empty "columnName".`);
        }
    }

    return { schema: parsed, schemaPath: "schema.json" };
}

/**
 * Stage 1 (v3): discoverPublic
 * Walks input.public dynamically and auto-loads ./schema.json from cwd if present (zero flags):
 *   - .html (DOM JSON specs with tagName -> json-to-html-zero)
 *   - .js   (ESTree Program JSON -> estree-printer)
 *   - .json (plain data JSON like columns.json -> JSON.stringify)
 */
export function discoverPublic(target = "all", { cwd = process.cwd() } = {}) {
    const normalized = String(target || "all").trim().replace(/\\/g, "/").replace(/^public\//, "") || "all";
    const allItems = collectAssets(input?.public);
    const available = allItems.map((item) => item.key);
    const defaultColumnsItem = allItems.find((item) => item.key === "show/columns.json");
    const defaultColumns = Array.isArray(defaultColumnsItem?.spec) ? defaultColumnsItem.spec : [];
    const { schema, schemaPath } = readLocalSchema(cwd);

    const items = normalized === "all"
        ? allItems
        : allItems.filter((item) => {
            if (item.key === normalized) return true;
            if (item.key.startsWith(`${normalized}/`)) return true;
            const withoutExt = item.key.replace(/\.(html|js|json)$/i, "");
            return withoutExt === normalized;
        });

    return {
        target: normalized,
        inputVersion: input?.version ?? null,
        schema,
        schemaPath,
        defaultColumns,
        available,
        items
    };
}
