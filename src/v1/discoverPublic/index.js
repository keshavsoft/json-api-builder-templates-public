import input from "json-api-builder-input";

function isHtmlSpec(value) {
    return Boolean(value && typeof value === "object" && !Array.isArray(value) && typeof value.tagName === "string");
}

function collectSpecs(tree, prefix = [], acc = []) {
    if (!tree || typeof tree !== "object") return acc;

    for (const [key, value] of Object.entries(tree)) {
        const parts = [...prefix, key];
        if (isHtmlSpec(value)) {
            const logicalKey = parts.join("/");
            acc.push({
                key: logicalKey,
                targetPath: `public/${logicalKey}.html`,
                spec: value
            });
        } else if (value && typeof value === "object" && !Array.isArray(value)) {
            collectSpecs(value, parts, acc);
        }
    }

    return acc;
}

/**
 * Stage 1: discoverPublic
 * Walks input.public dynamically (zero hardcoded page names) and filters by:
 *   - "all" (default)
 *   - exact key (e.g. "create" or "show/index")
 *   - folder prefix (e.g. "show" matches "show/index")
 */
export function discoverPublic(target = "all") {
    const normalized = String(target || "all").trim().replace(/\\/g, "/").replace(/^public\//, "").replace(/\.html$/i, "") || "all";
    const allItems = collectSpecs(input?.public);
    const available = allItems.map((item) => item.key);

    const items = normalized === "all"
        ? allItems
        : allItems.filter((item) => item.key === normalized || item.key.startsWith(`${normalized}/`));

    return {
        target: normalized,
        inputVersion: input?.version ?? null,
        available,
        items
    };
}
