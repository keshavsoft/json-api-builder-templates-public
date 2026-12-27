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

function buildShowHtmlWithStaticTable(htmlSpec, columns) {
    const pageSpec = structuredClone(htmlSpec);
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

/**
 * Stage 2 (v3): renderPublic
 * Renders each asset in memory using the right pure-JSON compiler:
 *   - show/columns.json -> uses ./schema.json when present
 *   - show/index.html   -> injects static table.simple (empty tbody) via json-renderers-run-instructions
 *   - html -> json-to-html-zero
 *   - js   -> estree-printer
 *   - json -> JSON.stringify
 */
export function renderPublic(plan) {
    const columns = Array.isArray(plan.schema) ? plan.schema : (plan.defaultColumns ?? []);

    const files = plan.items.map((item) => {
        let content;
        if (item.kind === "html") {
            const spec = item.key === "show/index.html" && columns.length > 0
                ? buildShowHtmlWithStaticTable(item.spec, columns)
                : item.spec;
            content = `<!doctype html>\n${returnString(spec, 0)}\n`;
        } else if (item.kind === "js") {
            const printed = printEstree(item.spec);
            content = printed.endsWith("\n") ? printed : `${printed}\n`;
        } else {
            const jsonData = item.key === "show/columns.json" && Array.isArray(plan.schema)
                ? plan.schema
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

    return {
        target: plan.target,
        inputVersion: plan.inputVersion,
        schemaPath: plan.schemaPath ?? null,
        files
    };
}
