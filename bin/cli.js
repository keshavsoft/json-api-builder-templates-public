#!/usr/bin/env node
import { placePublicTemplates, discoverPublic } from "../src/index.js";

const rawArgs = process.argv.slice(2);
const force = rawArgs.includes("--force");
const asJson = rawArgs.includes("--json");
const args = rawArgs.filter((arg) => arg !== "--force" && arg !== "--json");

const HELP_ARGS = new Set(["help", "-help", "--help", "h", "-h", "--h"]);
const isHelp = args.some((arg) => HELP_ARGS.has(arg.toLowerCase()));

if (isHelp) {
    const plan = discoverPublic("all");
    console.log("json-api-builder-templates-public (v3)");
    console.log("Create public/ and compile pure JSON assets from json-api-builder-input:");
    console.log("  ./schema.json (if present) -> static table.simple in show/index.html + public/show/columns.json");
    console.log("  .html -> json-to-html-zero | .js -> estree-printer | .json -> JSON.stringify");
    console.log("");
    console.log("Usage:");
    console.log("  json-api-builder-templates-public            # emit all public files");
    console.log("  json-api-builder-templates-public <target>   # emit one file or folder (e.g. create, show, show/index.html)");
    console.log("");
    console.log(`Available assets (input ${plan.inputVersion ?? "unknown"}):`);
    console.log(`  ${plan.available.join(", ") || "(none)"}`);
    console.log("");
    console.log("Optional schema.json (zero flags):");
    console.log("  Place ./schema.json in the current folder:");
    console.log("    [");
    console.log('      { "columnName": "date", "label": "Date", "type": "date", "width": "140px", "required": true },');
    console.log('      { "columnName": "patientName", "label": "Patient Name", "type": "text", "width": "260px", "required": true }');
    console.log("    ]");
    console.log('  Required per entry: non-empty "columnName" string.');
    console.log("  If absent -> falls back to default show/columns.json from json-api-builder-input.");
    console.log("");
    console.log("Flags:");
    console.log("  --force                          overwrite existing files");
    console.log("  --json                           print JSON output");
    console.log("  help, -help, --help, h, -h, --h  show this help");
    process.exit(0);
}

if (args.length > 1) {
    console.error("Expected at most one argument: <target> (default: all).");
    process.exit(1);
}

const target = args[0] || "all";
const result = placePublicTemplates({ cwd: process.cwd(), target, force });

if (asJson) {
    console.log(JSON.stringify(result, null, 2));
} else if (!result.ok) {
    console.error(result.error);
    if (result.available.length > 0) {
        console.error("Available:", result.available.join(", "));
    }
} else {
    console.log(
        result.schemaUsed
            ? `schema   ./${result.schemaPath} -> static table.simple + public/show/columns.json`
            : "schema   no ./schema.json found -> using default show/columns.json from input"
    );
    for (const f of result.created) console.log(`created  ${f}`);
    for (const f of result.skipped) console.log(`skipped  ${f}`);
    console.log(`Done! Created ${result.created.length}, skipped ${result.skipped.length}.`);
}

process.exit(result.ok ? 0 : 1);
