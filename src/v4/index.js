import { discoverPublic } from "./discoverPublic/index.js";
import { renderPublic } from "./renderPublic/index.js";
import { writePublic } from "./writePublic/index.js";

export { discoverPublic, renderPublic, writePublic };

/**
 * Clean 3-stage orchestrator (v3 — zero-flag ./schema.json -> static table.simple + public/show/columns.json):
 * 1. discoverPublic -> read & filter input.public recursively + auto-load ./schema.json if present
 * 2. renderPublic   -> build static table.simple in show/index.html + compile html/js/json
 * 3. writePublic    -> ensure public/ exists and write files safely
 */
export function placePublicTemplates({ cwd = process.cwd(), target = "all", force = false } = {}) {
    let plan;
    try {
        plan = discoverPublic(target, { cwd });
    } catch (error) {
        return {
            ok: false,
            cwd,
            target,
            inputVersion: null,
            schemaUsed: false,
            schemaPath: null,
            error: error.message,
            available: [],
            created: [],
            skipped: []
        };
    }

    if (plan.items.length === 0) {
        return {
            ok: false,
            cwd,
            target: plan.target,
            inputVersion: plan.inputVersion,
            schemaUsed: Boolean(plan.schema),
            schemaPath: plan.schemaPath,
            error: plan.available.length === 0
                ? "No public JSON specs found in json-api-builder-input (requires v19+)."
                : `No public template matched "${plan.target}".`,
            available: plan.available,
            created: [],
            skipped: []
        };
    }

    let rendered;
    try {
        rendered = renderPublic(plan);
    } catch (error) {
        return {
            ok: false,
            cwd,
            target: plan.target,
            inputVersion: plan.inputVersion,
            schemaUsed: Boolean(plan.schema),
            schemaPath: plan.schemaPath,
            error: error.message,
            available: plan.available,
            created: [],
            skipped: []
        };
    }

    const saved = writePublic(cwd, rendered, { force });

    const schemaUsed = plan.mode === "schemas" || Boolean(plan.schema);
    const schemaPath = plan.mode === "schemas"
        ? `schemas/ (${plan.tables.map((t) => t.name).join(", ")})`
        : plan.schemaPath;

    return {
        ok: true,
        cwd,
        target: plan.target,
        inputVersion: plan.inputVersion,
        schemaUsed,
        schemaPath,
        created: saved.created,
        skipped: saved.skipped
    };
}
