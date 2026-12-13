/**
 * Website standard guard (2026-12-13, DrMorgan):
 * short equal public pages, no repetition, every button backend-wired,
 * no dead buttons, no href="#".
 *
 * Static source locks — they fail the suite if a future edit re-adds a
 * dead control, a placeholder link, an unwired API call, or a repeated
 * marketing section.
 */

import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const WEB = join(__dirname, "..");

function walk(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p, exts));
    else if (exts.some((e) => name.endsWith(e))) out.push(p);
  }
  return out;
}

const tsxFiles = [
  ...walk(join(WEB, "app"), [".tsx"]),
  ...walk(join(WEB, "components"), [".tsx"]),
];
const htmlFiles = walk(join(WEB, "public"), [".html"]);
const rel = (p: string) => relative(WEB, p);

/** Extract opening tags, respecting {…} expressions (arrow `=>` inside). */
function openingTags(src: string, tag: string): string[] {
  const tags: string[] = [];
  const re = new RegExp(`<${tag}\\b`, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    let i = m.index + tag.length + 1;
    let depth = 0;
    let quote: string | null = null;
    for (; i < src.length; i++) {
      const c = src[i];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    tags.push(src.slice(m.index, i + 1));
  }
  return tags;
}

describe("website standard: no dead controls", () => {
  it('no href="#" placeholder links anywhere (tsx + public html)', () => {
    for (const f of [...tsxFiles, ...htmlFiles]) {
      const src = readFileSync(f, "utf8");
      expect(src, `${rel(f)} contains href="#"`).not.toMatch(/href\s*=\s*["'{]#["'}]/);
    }
  });

  it("every <button> is wired (onClick) or submits its form", () => {
    for (const f of tsxFiles) {
      const src = readFileSync(f, "utf8");
      for (const tag of openingTags(src, "button")) {
        const wired = tag.includes("onClick") || /type\s*=\s*["']submit["']/.test(tag);
        expect(wired, `${rel(f)} dead button: ${tag.slice(0, 140)}`).toBe(true);
      }
    }
  });

  it("every literal internal href points at a real page", () => {
    const pages = new Set<string>(["/demo/", "/demo/app/", "/demo/activate/"]);
    for (const f of walk(join(WEB, "app"), ["page.tsx"])) {
      const route = "/" + relative(join(WEB, "app"), f).replace(/\/?page\.tsx$/, "");
      pages.add(route === "/" ? "/" : route.replace(/\/$/, ""));
    }
    for (const f of tsxFiles) {
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(/href\s*=\s*"(\/[^"]*)"/g)) {
        const path = m[1].split(/[?#]/)[0];
        expect(pages.has(path), `${rel(f)} links to missing page ${path}`).toBe(true);
      }
    }
  });

  it("every literal /api/ call maps to a real route handler", () => {
    const routes = walk(join(WEB, "app", "api"), ["route.ts"]).map((f) =>
      relative(join(WEB, "app"), f).replace(/\/route\.ts$/, "").split("/"),
    );
    const exists = (segments: string[]) =>
      routes.some(
        (r) =>
          r.length === segments.length &&
          r.every((s, i) => s === segments[i] || /^\[.+\]$/.test(s)),
      );
    const sources = [...tsxFiles, ...walk(join(WEB, "lib"), [".ts"])];
    for (const f of sources) {
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(/["'`](\/api\/[^"'`?]+)["'`?]/g)) {
        const path = m[1].replace(/\$\{[^}]+\}/g, "[id]").replace(/\/$/, "");
        const segments = path.slice(1).split("/");
        expect(exists(segments), `${rel(f)} calls missing API ${path}`).toBe(true);
      }
    }
  });
});

describe("website standard: short equal pages, no repetition", () => {
  const publicPages = [
    "app/page.tsx",
    "app/how-it-works/page.tsx",
    "app/services/page.tsx",
    "app/roles/page.tsx",
    "app/contact/page.tsx",
  ];

  it("each public page stays short (<= 120 source lines)", () => {
    for (const p of publicPages) {
      const lines = readFileSync(join(WEB, p), "utf8").split("\n").length;
      expect(lines, `${p} is ${lines} lines`).toBeLessThanOrEqual(120);
    }
  });

  it("each marketing section renders on exactly one page", () => {
    for (const symbol of ["WORKFLOW_STEPS", "ROLE_CARDS", "SERVICE_CARDS", "MOBILE_NOTE"]) {
      const users = publicPages.filter((p) =>
        readFileSync(join(WEB, p), "utf8").includes(symbol),
      );
      expect(users.length, `${symbol} used by ${users.join(", ")}`).toBe(1);
    }
  });

  it("home page repeats no topic section (doors only)", () => {
    const home = readFileSync(join(WEB, "app/page.tsx"), "utf8");
    for (const symbol of ["WORKFLOW_STEPS", "ROLE_CARDS", "SERVICE_CARDS", "MOBILE_NOTE"]) {
      expect(home).not.toContain(symbol);
    }
  });
});
