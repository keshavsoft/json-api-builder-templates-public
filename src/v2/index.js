import { discoverPublic } from "./discoverPublic/index.js";
import { renderPublic } from "./renderPublic/index.js";
import { writePublic } from "./writePublic/index.js";

export { discoverPublic, renderPublic, writePublic };

/**
 * Clean 3-stage orchestrator (v2 — handles .html, .js ESTree, and .json specs):
 * 1. discoverPublic → read & filter input.public recursively
 * 2. renderPublic   → html via json-to-html-zero, js via estree-printer, json via JSON.stringify
 * 3. writePublic    → ensure public/ exists and write files safely
 */
export function placePublicTemplates({ cwd = process.cwd(), target = "all", force = false } = {}) {
    const plan = discoverPublic(target);
    if (plan.items.length === 0) {
        return {
            ok: false,
            cwd,
            target: plan.target,
            inputVersion: plan.inputVersion,
            error: plan.available.length === 0
                ? "No public JSON specs found in json-api-builder-input (requires v19+)."
                : `No public template matched "${plan.target}".`,
            available: plan.available,
            created: [],
            skipped: []
        };
    }

    const rendered = renderPublic(plan);
    const saved = writePublic(cwd, rendered, { force });

    return {
        ok: true,
        cwd,
        target: plan.target,
        inputVersion: plan.inputVersion,
        created: saved.created,
        skipped: saved.skipped
    };
}
