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

function validateColumns(parsed, label) {
    if (!Array.isArray(parsed)) {
        throw new Error(`${label} must be a JSON array of column objects (each with a non-empty columnName).`);
    }

    for (const [index, col] of parsed.entries()) {
        if (!col || typeof col !== "object" || typeof col.columnName !== "string" || !col.columnName.trim()) {
            throw new Error(`${label} entry at index ${index} must be an object with a non-empty "columnName".`);
        }
    }
}

function readLocalSchemasDir(cwd) {
    const schemasDir = path.resolve(cwd, "schemas");
    if (!fs.existsSync(schemasDir) || !fs.statSync(schemasDir).isDirectory()) {
        return [];
    }

    const files = fs
        .readdirSync(schemasDir, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
        .map((entry) => entry.name)
        .sort((a, b) => a.localeCompare(b));

    return files.map((fileName) => {
        const absPath = path.join(schemasDir, fileName);
        const columns = JSON.parse(fs.readFileSync(absPath, "utf8"));
        validateColumns(columns, `schemas/${fileName}`);
        return {
            name: path.basename(fileName, ".json"),
            schemaPath: `schemas/${fileName}`,
            columns
        };
    });
}

function readLocalSchema(cwd) {
    const schemaFile = path.resolve(cwd, "schema.json");
    if (!fs.existsSync(schemaFile)) {
        return { schema: null, schemaPath: null };
    }

    const parsed = JSON.parse(fs.readFileSync(schemaFile, "utf8"));
    validateColumns(parsed, "schema.json");
    return { schema: parsed, schemaPath: "schema.json" };
}

function matchesTarget(item, normalized) {
    if (normalized === "all") return true;
    if (item.key === normalized) return true;
    if (item.key.startsWith(`${normalized}/`)) return true;
    const withoutExt = item.key.replace(/\.(html|js|json)$/i, "");
    return withoutExt === normalized;
}

/**
 * Stage 1 (v4): discoverPublic
 * - When schemas/*.json exist, expands input.public per table: public/<table>/{create.html, show/*} + public/index.html
 * - Otherwise falls back to v3 single ./schema.json behavior.
 */
export function discoverPublic(target = "all", { cwd = process.cwd() } = {}) {
    const normalized = String(target || "all").trim().replace(/\\/g, "/").replace(/^public\//, "") || "all";
    const baseItems = collectAssets(input?.public);
    const defaultColumnsItem = baseItems.find((item) => item.key === "show/columns.json");
    const defaultColumns = Array.isArray(defaultColumnsItem?.spec) ? defaultColumnsItem.spec : [];
    const tableSchemas = readLocalSchemasDir(cwd);

    if (tableSchemas.length > 0) {
        const expandedItems = [];

        for (const table of tableSchemas) {
            for (const item of baseItems) {
                expandedItems.push({
                    ...item,
                    baseKey: item.key,
                    table: table.name,
                    schema: table.columns,
                    schemaPath: table.schemaPath,
                    key: `${table.name}/${item.key}`,
                    targetPath: `public/${table.name}/${item.key}`
                });
            }
        }

        const available = expandedItems.map((item) => item.key);
        const items = expandedItems.filter((item) => matchesTarget(item, normalized));

        return {
            target: normalized,
            inputVersion: input?.version ?? null,
            mode: "schemas",
            tables: tableSchemas,
            schema: null,
            schemaPath: null,
            defaultColumns,
            available,
            items
        };
    }

    const available = baseItems.map((item) => item.key);
    const { schema, schemaPath } = readLocalSchema(cwd);
    const items = baseItems.filter((item) => matchesTarget(item, normalized));

    return {
        target: normalized,
        inputVersion: input?.version ?? null,
        mode: "single",
        tables: [],
        schema,
        schemaPath,
        defaultColumns,
        available,
        items
    };
}
