/** Uvibe over MCP. Read-only: it answers from what was packed into it, touches no files, and calls the license service when a Pro kit, Pro materials or get_example is asked for. */
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";
import { brief, chainCode, componentCode } from "@/lib/brief";
import { filesOf, itemById, pathOf, published, search, type Item } from "@/lib/catalog";
import { contract, CONTRACT_VERSION, rulesText } from "@/lib/contract";
import { designMd } from "@/lib/designmd";
import { isProKit, KEY_SHAPE } from "@/lib/license-plans";
import { byId, defaults } from "@/lib/registry";
import { CHECKS, reviewCss, verdict } from "@/lib/standard";
import { settingsOf, PRESETS } from "@/lib/theme";
import { recipeCss, recipeOf } from "@/ui/motion-recipe";
import sources from "virtual:sources";

const SITE = (process.env.UVIBE_SITE ?? "").replace(/\/$/, "");
const KEY = (process.env.UVIBE_KEY ?? "").trim();
const LICENSE = SITE || "https://uvibe.dev";
const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const json = (o: object) => ({ ...text(JSON.stringify(o, null, 2)), structuredContent: o as Record<string, unknown> });
const missing = (id: string) => ({ ...text(`There is nothing called "${id}". Use search_library to see what there is.`), isError: true });
const locked = (id: string) => ({ ...text(`${id} is a Pro kit. Play with it on the site. Copying or installing its source needs a verified UVIBE_KEY in the MCP settings. Plans are at ${LICENSE}/pricing.`), isError: true });
const brief_ = (i: Item) => ({ id: i.id, kind: i.kind, name: i.name, summary: i.summary, use: i.use, avoid: i.avoid });
const codeOf = (i: Item) => (i.kind === "component" ? componentCode(i.id, defaults(byId(i.id)!)) : chainCode(i.id, recipeOf("arrive")));
const command = (id: string) => (SITE ? `npx shadcn@latest add ${SITE}/r/${id}.json` : "");
const id = z.string().max(40).describe("An id from search_library, such as dial or motion-mixer"), look = { readOnlyHint: true, openWorldHint: false };
let licensed: Promise<boolean> | undefined;
const hasLicense = () => licensed ??= (async () => {
  if (!KEY_SHAPE.test(KEY)) return false;
  try {
    const r = await fetch(`${LICENSE}/v1/license/verify`, { headers: { authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(8000) });
    const j = await r.json() as { valid?: boolean };
    return r.ok && j.valid === true;
  } catch { return false; }
})();
const allowed = async (item: string) => !isProKit(item) || await hasLicense();
const lockedExample = () => ({ ...text(`The Motion Mixer example is a Pro kit. Play with it on the site. Copying its code needs a verified UVIBE_KEY in the MCP settings. Plans are at ${LICENSE}/pricing.`), isError: true });
const lockedPro = () => ({ ...text(`The 24 Pro living materials need a verified UVIBE_KEY in the MCP settings. The five starter materials are still in this answer's free source. Plans are at ${LICENSE}/pricing.`), isError: true });
let pro: Promise<Record<string, Record<string, string>> | null> | undefined;
const proFiles = () => pro ??= (async () => {
  if (!(await hasLicense())) return null;
  try {
    const r = await fetch(`${LICENSE}/v1/pro/source`, { headers: { authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(8000) });
    const j = await r.json() as { files?: Record<string, Record<string, string>> };
    return r.ok && j.files ? j.files : null;
  } catch { return null; }
})();
const sourceOf = async (id: string) => {
  const packed = Object.fromEntries([...filesOf(id), "tokens.css"].map((f) => [`components/living/${f}`, sources[f]]));
  if (id !== "surface" && !isProKit(id)) return packed;
  if (!(await hasLicense())) return id === "surface" ? packed : null;
  const full = await proFiles();
  if (id === "surface") {
    if (!full?.surface) return null;
    return { ...packed, ...Object.fromEntries(Object.entries(full.surface).map(([f, c]) => [`components/living/${f}`, c])) };
  }
  if (full?.[id]) return { ...packed, ...Object.fromEntries(Object.entries(full[id]).map(([f, c]) => [`components/living/${f}`, c])) };
  return packed;
};

export function build() {
  const s = new McpServer({ name: "uvibe", version: "1.0.0" }, { capabilities: { tools: {} }, instructions: "Search first, then get_item for the props and source. Read get_design_rules before writing UI, and run review_css on the CSS you write before you finish. The 17 components and five starter materials are free to copy. The 24 Pro materials, Motion Mixer, Motion Studio and get_example need a verified UVIBE_KEY." });
  s.registerTool("search_library", { title: "Search the library", description: "Find components, blocks and screens by what they are for. With no query it lists everything.", annotations: look, inputSchema: z.object({ query: z.string().max(120).default(""), kind: z.enum(["component", "block", "screen"]).optional() }) },
    async ({ query, kind }) => { const items = search(query, kind); return json({ count: items.length, of: published().length, items: items.map(brief_) }); });
  s.registerTool("get_item", { title: "Get one item", description: "Props, accessibility, usage and, if asked, the full source of one item and every file it needs.", annotations: look, inputSchema: z.object({ id, source: z.boolean().default(false).describe("Include the source files. They are long.") }) },
    async ({ id, source }) => {
      const i = itemById(id); if (!i) return missing(id);
      if (source && !(await allowed(id))) return locked(id);
      const files = source ? await sourceOf(id) : null;
      if (source && !files) return id === "surface" ? lockedPro() : locked(id);
      const { access, status, starter: _, files: _f, ...rest } = i;
      return json({ ...rest, access, status, path: pathOf(i), dependencies: ["react@19"], props: byId(id)?.props ?? "See the interface at the top of the source file.", usage: codeOf(i), files: [...filesOf(id), "tokens.css"], ...(source && { source: files }) });
    });
  s.registerTool("get_install", { title: "How to install", description: "The steps to add one item to a React project, and the files it writes.", annotations: look, inputSchema: z.object({ id }) },
    async ({ id }) => { const i = itemById(id); if (!i) return missing(id); return json({ id, ...(SITE ? { command: command(id) } : { note: "No library address is set (UVIBE_SITE), so there is no install command to give. Call get_item with source: true and write its files as they are." }), files: [...filesOf(id), "tokens.css"].map((f) => `components/living/${f}`), then: ['Import "components/living/tokens.css" and "components/living/living.css" once, near the root.', `Use it:\n${codeOf(i)}`], needs: "React 19. Nothing else." }); });
  s.registerTool("get_design_rules", { title: "Design rules", description: "Rules that hold in every theme, how to compose, what to avoid, and a review checklist.", annotations: look, inputSchema: z.object({ format: z.enum(["text", "json", "design.md"]).default("text").describe("design.md gives one file to save in the project, in Google's open DESIGN.md format"), theme: z.enum(PRESETS.map((p) => p.id) as [string, ...string[]]).default("porcelain").describe("Only used by design.md") }) },
    async ({ format, theme }) => (format === "design.md" ? text(designMd(settingsOf(theme))) : format === "json" ? json(contract()) : text(`# Uvibe design rules, contract ${CONTRACT_VERSION}\n\n${rulesText()}`)));
  s.registerTool("review_css", { title: "Review CSS", description: "Checks CSS against the standard: spacing, text sizes, breakpoints, control size, focus, motion and colour. Returns each problem with its line and what to use instead. Run it on what you wrote, fix what it finds, and run it again.", annotations: look, inputSchema: z.object({ css: z.string().max(120_000).describe("The CSS itself, not a path"), only_must: z.boolean().default(false).describe("Leave out suggestions") }) },
    async ({ css, only_must }) => { const r = reviewCss(css), findings = only_must ? r.findings.filter((f) => f.level === "must") : r.findings; return json({ verdict: verdict(r), checked: r.checked, findings: findings.slice(0, 100), ...(findings.length > 100 && { more: findings.length - 100 }), rules: CHECKS, limits: "This reads the CSS only. Look at the finished page as well, at 390 and 1280 pixels wide." }); });
  s.registerTool("get_example", { title: "A worked example", description: "The Motion Mixer set to a preset and a theme: the code, the CSS for the movement, and the full brief. Needs a verified UVIBE_KEY.", annotations: look, inputSchema: z.object({ preset: z.enum(["arrive", "swing", "unfold", "ripple", "still"]).default("arrive"), theme: z.enum(PRESETS.map((p) => p.id) as [string, ...string[]]).default("porcelain") }) },
    async ({ preset, theme }) => { if (!(await hasLicense())) return lockedExample(); const r = recipeOf(preset), code = chainCode("motion-mixer", r); return json({ code, css: recipeCss(r), brief: brief("motion-mixer", code, settingsOf(theme), command("motion-mixer") || "Write the files from get_item with source: true", r) }); });
  return s;
}
serveStdio(build);
