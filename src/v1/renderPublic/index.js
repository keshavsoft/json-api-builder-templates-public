import { returnString } from "json-to-html-zero";

/**
 * Stage 2: renderPublic
 * Compiles each JSON HTML spec in memory using json-to-html-zero (zero DOM / JSDOM).
 */
export function renderPublic(plan) {
    const files = plan.items.map((item) => ({
        key: item.key,
        targetPath: item.targetPath,
        content: `<!doctype html>\n${returnString(item.spec, 0)}\n`
    }));

    return {
        target: plan.target,
        inputVersion: plan.inputVersion,
        files
    };
}
