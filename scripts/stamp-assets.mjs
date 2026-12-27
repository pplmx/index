#!/usr/bin/env node

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const HASH_LENGTH = 10;
const args = new Set(process.argv.slice(2));
const checkOnly = args.has("--check");

if ([...args].some((arg) => arg !== "--check")) {
    console.error("Usage: node scripts/stamp-assets.mjs [--check]");
    process.exit(2);
}

function read(relativePath) {
    return readFileSync(join(ROOT, relativePath), "utf8");
}

function shortHash(content) {
    return createHash("sha256").update(content).digest("hex").slice(0, HASH_LENGTH);
}

function replaceExactly(source, pattern, replacement, description) {
    let count = 0;
    const result = source.replace(pattern, (...match) => {
        count += 1;
        return replacement(...match);
    });
    if (count !== 1) {
        throw new Error(`Expected exactly one ${description}, found ${count}`);
    }
    return result;
}

function stampIndex(source, cssHash, appHash) {
    const withCss = replaceExactly(
        source,
        /(\bhref=(["']))\/index\.css(?:\?v=[0-9a-f]+)?\2/g,
        (_match, prefix, quote) => `${prefix}/index.css?v=${cssHash}${quote}`,
        "index.css reference in index.html"
    );
    return replaceExactly(
        withCss,
        /(\bsrc=(["']))\/app\.js(?:\?v=[0-9a-f]+)?\2/g,
        (_match, prefix, quote) => `${prefix}/app.js?v=${appHash}${quote}`,
        "app.js reference in index.html"
    );
}

function stampSakura(source, sakuraHash) {
    return replaceExactly(
        source,
        /(["'`])\/sakura\.js(?:\?v=[0-9a-f]+)?\1/g,
        (_match, quote) => `${quote}/sakura.js?v=${sakuraHash}${quote}`,
        "sakura.js reference in app.js"
    );
}

try {
    const css = read("index.css");
    const sakura = read("sakura.js");
    const appSource = read("app.js");
    const indexSource = read("index.html");

    const cssHash = shortHash(css);
    const sakuraHash = shortHash(sakura);
    const expectedApp = stampSakura(appSource, sakuraHash);
    const appHash = shortHash(expectedApp);
    const expectedIndex = stampIndex(indexSource, cssHash, appHash);

    if (checkOnly) {
        const problems = [];
        if (appSource !== expectedApp) {
            problems.push("app.js has a stale sakura.js version");
        }
        if (indexSource !== expectedIndex) {
            problems.push("index.html has stale index.css or app.js versions");
        }
        if (problems.length > 0) {
            console.error(`Asset version check failed: ${problems.join("; ")}`);
            console.error("Run `node scripts/stamp-assets.mjs` and commit the result.");
            process.exit(1);
        }
        console.log("Asset versions are up to date.");
        process.exit(0);
    }

    const changed = [];
    if (appSource !== expectedApp) {
        writeFileSync(join(ROOT, "app.js"), expectedApp);
        changed.push("app.js");
    }
    if (indexSource !== expectedIndex) {
        writeFileSync(join(ROOT, "index.html"), expectedIndex);
        changed.push("index.html");
    }

    if (changed.length > 0) {
        console.log(`Stamped ${changed.join(", ")}.`);
    } else {
        console.log("Asset versions are already up to date.");
    }
} catch (error) {
    console.error(`Asset stamping failed: ${error.message}`);
    process.exit(1);
}
