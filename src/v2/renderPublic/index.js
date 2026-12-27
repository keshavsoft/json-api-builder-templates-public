import { returnString } from "json-to-html-zero";
import printEstree from "estree-printer";

/**
 * Stage 2 (v2): renderPublic
 * Renders each asset in memory using the right pure-JSON compiler:
 *   - html -> json-to-html-zero
 *   - js   -> estree-printer
 *   - json -> JSON.stringify
 */
export function renderPublic(plan) {
    const files = plan.items.map((item) => {
        let content;
        if (item.kind === "html") {
            content = `<!doctype html>\n${returnString(item.spec, 0)}\n`;
        } else if (item.kind === "js") {
            const printed = printEstree(item.spec);
            content = printed.endsWith("\n") ? printed : `${printed}\n`;
        } else {
            content = `${JSON.stringify(item.spec, null, 2)}\n`;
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
        files
    };
}
