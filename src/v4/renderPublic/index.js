import { returnString } from "json-to-html-zero";
import printEstree from "estree-printer";
import runInstructions from "json-renderers-run-instructions";

function findNodeById(node, id) {
    if (!node || typeof node !== "object") return null;
    if (node.attributes?.id === id) return node;
    if (Array.isArray(node.children)) {
        for (const child of node.children) {
            const match = findNodeById(child, id);
            if (match) return match;
        }
    }
    return null;
}

function findFirstTag(node, tagName) {
    if (!node || typeof node !== "object") return null;
    if (node.tagName === tagName) return node;
    if (Array.isArray(node.children)) {
        for (const child of node.children) {
            const match = findFirstTag(child, tagName);
            if (match) return match;
        }
    }
    return null;
}

function replaceStringLiterals(node, replacements) {
    if (Array.isArray(node)) {
        for (const item of node) replaceStringLiterals(item, replacements);
        return node;
    }

    if (!node || typeof node !== "object") return node;

    if (node.type === "Literal" && typeof node.value === "string" && Object.hasOwn(replacements, node.value)) {
        const nextValue = replacements[node.value];
        node.value = nextValue;
        node.raw = JSON.stringify(nextValue);
    }

    for (const value of Object.values(node)) {
        replaceStringLiterals(value, replacements);
    }

    return node;
}

function inferInputType(col) {
    if (col.type) return col.type;
    const name = col.columnName.toLowerCase();
    if (name.includes("mobile") || name.includes("phone")) return "tel";
    if (name.includes("email")) return "email";
    if (name.includes("date")) return "date";
    if (name === "age" || name.includes("count") || name.includes("number")) return "number";
    return "text";
}

function buildCreateHtmlForTable(htmlSpec, tableName, columns) {
    const pageSpec = structuredClone(htmlSpec);
    const titleEl = findFirstTag(pageSpec, "title");
    if (titleEl) titleEl.textContent = `Create — ${tableName}`;

    const h1El = findFirstTag(pageSpec, "h1");
    if (h1El) h1El.textContent = `New ${tableName}`;

    const formEl = findFirstTag(pageSpec, "form");
    if (formEl) {
        formEl.attributes = {
            id: `${tableName}-form`,
            action: `/${tableName}/create`,
            method: "POST"
        };

        const fieldNodes = columns.map((col, idx) => ({
            tagName: "div",
            classList: ["mb-3"],
            children: [
                {
                    tagName: "label",
                    classList: ["form-label"],
                    attributes: { for: col.columnName },
                    textContent: col.label || col.columnName
                },
                {
                    tagName: "input",
                    classList: ["form-control"],
                    attributes: {
                        type: inferInputType(col),
                        id: col.columnName,
                        name: col.columnName,
                        placeholder: `Enter ${col.label || col.columnName}...`,
                        ...(idx === 0 ? { required: true, autofocus: true } : {})
                    }
                }
            ]
        }));

        formEl.children = [
            ...fieldNodes,
            {
                tagName: "div",
                classList: ["d-flex", "justify-content-end", "gap-2"],
                children: [
                    {
                        tagName: "button",
                        classList: ["btn", "btn-success"],
                        attributes: { type: "submit" },
                        textContent: "Save"
                    }
                ]
            }
        ];
    }

    const bodyEl = findFirstTag(pageSpec, "body");
    if (bodyEl && Array.isArray(bodyEl.children)) {
        bodyEl.children.push({
            tagName: "script",
            attributes: {
                src: "./create.js",
                type: "module"
            }
        });
    }

    return pageSpec;
}

function buildCreateJsForTable(tableName) {
    return [
        `const form = document.getElementById(${JSON.stringify(`${tableName}-form`)});`,
        `form.addEventListener("submit", async (event) => {`,
        `  event.preventDefault();`,
        `  const payload = Object.fromEntries(new FormData(form).entries());`,
        `  const res = await fetch(${JSON.stringify(`/${tableName}/create`)}, {`,
        `    method: "POST",`,
        `    headers: { "Content-Type": "application/json" },`,
        `    body: JSON.stringify(payload)`,
        `  });`,
        `  if (res.ok) {`,
        `    window.location.href = "./show/index.html";`,
        `  } else {`,
        `    alert("Failed to save record (" + res.status + ")");`,
        `  }`,
        `});`,
        ``
    ].join("\n");
}

function buildShowHtmlWithStaticTable(htmlSpec, columns, tableName = null) {
    const pageSpec = structuredClone(htmlSpec);
    if (tableName) {
        const titleEl = findFirstTag(pageSpec, "title");
        if (titleEl) titleEl.textContent = `${tableName} — Show All`;
        const h1El = findFirstTag(pageSpec, "h1");
        if (h1El) h1El.textContent = `${tableName} — Show All`;
    }

    const slot = findNodeById(pageSpec, "table");
    if (!slot) {
        throw new Error('Could not find id="table" mount slot in show/index.json.');
    }

    const tableSpec = runInstructions({
        instructionMainKey: "table",
        instructionSubKey: "simple",
        data: { columns, data: [] }
    });

    slot.children = [tableSpec];
    return pageSpec;
}

function buildTablesIndexHtml(tables) {
    const spec = {
        tagName: "html",
        attributes: { lang: "en" },
        children: [
            {
                tagName: "head",
                children: [
                    { tagName: "meta", attributes: { charset: "UTF-8" } },
                    { tagName: "meta", attributes: { name: "viewport", content: "width=device-width, initial-scale=1.0" } },
                    { tagName: "title", textContent: "Tables" },
                    {
                        tagName: "link",
                        attributes: {
                            href: "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css",
                            rel: "stylesheet"
                        }
                    }
                ]
            },
            {
                tagName: "body",
                classList: ["bg-light"],
                children: [
                    {
                        tagName: "main",
                        classList: ["container", "py-4", "mx-auto"],
                        attributes: { style: "max-width: 640px;" },
                        children: [
                            { tagName: "h1", classList: ["h4", "mb-3"], textContent: "Tables" },
                            {
                                tagName: "div",
                                classList: ["list-group", "shadow-sm"],
                                children: tables.map((table) => ({
                                    tagName: "div",
                                    classList: ["list-group-item", "d-flex", "justify-content-between", "align-items-center"],
                                    children: [
                                        { tagName: "span", classList: ["fw-semibold"], textContent: table.name },
                                        {
                                            tagName: "div",
                                            classList: ["d-flex", "gap-2"],
                                            children: [
                                                {
                                                    tagName: "a",
                                                    classList: ["btn", "btn-sm", "btn-outline-primary"],
                                                    attributes: { href: `./${table.name}/show/index.html` },
                                                    textContent: "Show All"
                                                },
                                                {
                                                    tagName: "a",
                                                    classList: ["btn", "btn-sm", "btn-success"],
                                                    attributes: { href: `./${table.name}/create.html` },
                                                    textContent: "+ New"
                                                }
                                            ]
                                        }
                                    ]
                                }))
                            }
                        ]
                    }
                ]
            }
        ]
    };

    return `<!doctype html>\n${returnString(spec, 0)}\n`;
}

/**
 * Stage 2 (v4): renderPublic
 * Supports both schemas/*.json multi-table mode and single ./schema.json mode.
 */
export function renderPublic(plan) {
    const files = plan.items.map((item) => {
        const baseKey = item.baseKey || item.key;
        const columns = Array.isArray(item.schema)
            ? item.schema
            : Array.isArray(plan.schema)
                ? plan.schema
                : (plan.defaultColumns ?? []);

        let content;
        if (item.kind === "html") {
            let spec = item.spec;
            if (baseKey === "show/index.html" && columns.length > 0) {
                spec = buildShowHtmlWithStaticTable(item.spec, columns, item.table || null);
            } else if (baseKey === "create.html" && item.table) {
                spec = buildCreateHtmlForTable(item.spec, item.table, columns);
            }
            content = `<!doctype html>\n${returnString(spec, 0)}\n`;
        } else if (item.kind === "js") {
            const ast = item.table
                ? replaceStringLiterals(structuredClone(item.spec), {
                    "/read": `/${item.table}/read`
                })
                : item.spec;
            const printed = printEstree(ast);
            content = printed.endsWith("\n") ? printed : `${printed}\n`;
        } else {
            const jsonData = baseKey === "show/columns.json"
                ? (Array.isArray(item.schema) ? item.schema : Array.isArray(plan.schema) ? plan.schema : item.spec)
                : item.spec;
            content = `${JSON.stringify(jsonData, null, 2)}\n`;
        }

        return {
            key: item.key,
            kind: item.kind,
            targetPath: item.targetPath,
            content
        };
    });

    if (plan.mode === "schemas" && plan.tables.length > 0) {
        for (const table of plan.tables) {
            const createKey = `${table.name}/create.html`;
            if (files.some((f) => f.key === createKey)) {
                files.push({
                    key: `${table.name}/create.js`,
                    kind: "js",
                    targetPath: `public/${table.name}/create.js`,
                    content: buildCreateJsForTable(table.name)
                });
            }
        }
    }

    if (plan.mode === "schemas" && plan.target === "all" && plan.tables.length > 0) {
        files.unshift({
            key: "index.html",
            kind: "html",
            targetPath: "public/index.html",
            content: buildTablesIndexHtml(plan.tables)
        });
    }

    return {
        target: plan.target,
        inputVersion: plan.inputVersion,
        mode: plan.mode,
        tables: plan.tables?.map((t) => t.name) ?? [],
        schemaPath: plan.schemaPath ?? null,
        files
    };
}
