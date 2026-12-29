import fs from "node:fs";
import path from "node:path";

/**
 * Stage 3 (v3): writePublic
 * Ensures public/ (and any nested directories) exists and writes rendered files safely.
 */
export function writePublic(cwd, rendered, { force = false } = {}) {
    const publicDir = path.resolve(cwd, "public");
    fs.mkdirSync(publicDir, { recursive: true });

    const created = [];
    const skipped = [];

    for (const file of rendered.files) {
        const dest = path.resolve(cwd, file.targetPath);
        fs.mkdirSync(path.dirname(dest), { recursive: true });

        if (!force && fs.existsSync(dest)) {
            skipped.push(file.targetPath);
            continue;
        }

        fs.writeFileSync(dest, file.content, "utf8");
        created.push(file.targetPath);
    }

    return { publicDir, created, skipped };
}
