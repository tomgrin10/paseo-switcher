// Arrow placement on each Paseo sidebar header shape, in a real browser, with no daemon.
// Paseo's web build never draws the desktop window-chrome row, so these fixtures rebuild the
// sidebar top of each version (left-sidebar.tsx DesktopSidebar) and run the real client/web.ts:
//   0.16 desktop  drag area [chrome row 36px, nav group]
//   0.16 web      drag area [nav group]
//   0.17 desktop  drag area [chrome row 36px], sidebar-nav-scroll [nav group], separator
//   0.17 web      drag area [drag strip 8px], sidebar-nav-scroll [nav group], separator
//   0.21 desktop  drag area [top bar 36px [traffic lights, spacer, actions [search, new]]]
//   0.21 web      drag area [top bar 36px [sidebar button, spacer, actions [search, new]]]
// Usage: node test/e2e/sidebar-header.mjs [--client <dir>] [--out <dir>]
// --client points at another checkout's client/ (to render "before"); --out writes PNGs.

import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright-core";
import ts from "typescript";

const { values } = parseArgs({
  options: {
    client: { type: "string", default: "client" },
    out: { type: "string" },
  },
});
const clientDir = resolve(values.client);
const ORIGIN = "http://fixture.test";

function moduleSource(name) {
  if (name === "rn") return 'export const Platform = { OS: "web" };';
  const source = readFileSync(join(clientDir, `${name}.ts`), "utf8");
  return ts
    .transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
      },
    })
    .outputText.replace(/from "react-native"/g, 'from "./rn.js"')
    .replace(/from "\.\/([\w-]+)"/g, 'from "./$1.js"');
}

const rows = ["acme/app", "acme/billing-api", "example/docs", "example/site"]
  .map((name) => `<div class="ws"><div dir="auto">${name}</div></div>`)
  .join("");
const navGroup = `<div class="group">
  <div class="row" data-testid="sidebar-global-new-workspace"><span class="icon">+</span><div dir="auto">New workspace</div></div>
  <div class="row" data-testid="sidebar-sessions"><span class="icon">◷</span><div dir="auto">Sessions</div></div>
</div>`;
const chromeRow = `<div class="chrome" data-fixture="chrome">
  <span class="light" style="background:#ff5f57"></span><span class="light" style="background:#febc2e"></span><span class="light" style="background:#28c840"></span>
  <button class="collapse" data-fixture="collapse" aria-label="Collapse sidebar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg></button>
</div>`;
const scroll = (inner) =>
  `<div data-testid="sidebar-nav-scroll" class="navscroll"><div>${inner}</div></div><div data-testid="sidebar-nav-separator" class="sep"></div>`;
// 0.21 (DesktopSidebarTopChrome): Search and New workspace are 26px icon buttons on the right of
// the top bar; the sidebar button shows on the left unless window controls sit there.
const icon = (testid, label, path) =>
  `<button class="iconbtn" data-testid="${testid}" aria-label="${label}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6b6b73" stroke-width="1.75"><path d="${path}"/></svg></button>`;
const topBar = (leading) => `<div class="drag"><div class="topbar" data-fixture="topbar">${leading}<div class="flex"></div>
  <div class="actions">${icon("sidebar-search", "Search", "m21 21-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14")}${icon("sidebar-global-new-workspace", "New workspace", "M12 5v14M5 12h14")}</div>
</div></div>`;
const lights = `<span class="light" data-fixture="leading" style="background:#ff5f57"></span><span class="light" style="background:#febc2e"></span><span class="light" style="background:#28c840"></span>`;
const SHAPES = {
  "0.16-desktop": {
    chrome: true,
    html: `<div class="drag">${chromeRow}${navGroup}</div><div class="sep"></div>`,
  },
  "0.16-web": {
    chrome: false,
    html: `<div class="drag">${navGroup}</div><div class="sep"></div>`,
  },
  "0.17-desktop": {
    chrome: true,
    html: `<div class="drag">${chromeRow}</div>${scroll(navGroup)}`,
  },
  "0.17-web": {
    chrome: false,
    html: `<div class="drag"><div class="strip" data-testid="sidebar-nav-drag-strip"></div></div>${scroll(navGroup)}`,
  },
  "0.21-desktop": { topbar: true, html: topBar(lights) },
  "0.21-web": {
    topbar: true,
    html: topBar(
      `<button class="collapse" data-fixture="leading" aria-label="Collapse sidebar" style="margin-left:0"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg></button>`,
    ),
  },
};

const page = (html) => `<!doctype html><html><head><meta charset="utf-8"><style>
:root { --bg:#f7f7f8; --fg:#3a3a40; --muted:#6b6b73; --line:#e3e3e7; --main:#ffffff; }
@media (prefers-color-scheme: dark) { :root { --bg:#18181b; --fg:#d4d4d8; --muted:#a1a1aa; --line:#2c2c31; --main:#0f0f11; } }
body { margin:0; font:13px/1.2 -apple-system, "Segoe UI", sans-serif; background:var(--main); color:var(--fg); }
.sidebar { position:fixed; inset:0 auto 0 0; width:280px; background:var(--bg); border-right:1px solid var(--line); display:flex; flex-direction:column; }
.drag { position:relative; }
.chrome { position:relative; height:36px; display:flex; align-items:center; gap:8px; padding:0 12px; }
.light { width:12px; height:12px; border-radius:50%; }
.collapse { margin-left:14px; appearance:none; border:0; background:none; color:var(--muted); width:28px; height:28px; display:flex; align-items:center; justify-content:center; padding:0; }
.strip { height:8px; }
.topbar { position:relative; height:36px; display:flex; flex-direction:row; align-items:center; gap:8px; padding:0 8px 0 16px; }
.flex { flex:1; }
.actions { display:flex; flex-direction:row; align-items:center; gap:2px; margin-right:4px; }
.iconbtn { appearance:none; border:0; background:none; width:26px; height:26px; display:flex; align-items:center; justify-content:center; padding:0; }
.navscroll { flex-grow:0; flex-shrink:1; max-height:50%; overflow:auto; }
.group { gap:2px; padding-bottom:6px; display:flex; flex-direction:column; }
.row, .ws { height:32px; display:flex; align-items:center; gap:8px; padding:0 12px; }
.row [dir], .ws [dir] { color:var(--muted); }
.icon { width:16px; text-align:center; color:var(--muted); }
.sep { height:1px; background:var(--line); }
.section { padding:12px 12px 4px; font-size:11px; color:var(--muted); text-transform:uppercase; letter-spacing:.04em; }
</style></head><body><div class="sidebar">${html}<div class="section">Workspaces</div>${rows}</div></body></html>`;

const browser = await chromium.launch({ headless: true });
let failures = 0;
try {
  for (const [shape, { chrome, topbar, html }] of Object.entries(SHAPES)) {
    for (const colorScheme of values.out ? ["light", "dark"] : ["light"]) {
      const context = await browser.newContext({
        viewport: { width: 640, height: 360 },
        deviceScaleFactor: 2,
        colorScheme,
      });
      const tab = await context.newPage();
      await tab.route(`${ORIGIN}/**`, (route) => {
        const path = new URL(route.request().url()).pathname;
        if (path === "/")
          return route.fulfill({ contentType: "text/html", body: page(html) });
        const name = path.slice(1).replace(/\.js$/, "");
        return route.fulfill({
          contentType: "text/javascript",
          body: moduleSource(name),
        });
      });
      await tab.goto(`${ORIGIN}/`);
      const rowBefore = await tab
        .getByTestId("sidebar-global-new-workspace")
        .boundingBox();
      await tab.evaluate(async () => {
        const { installHistory } = await import("/web.js");
        installHistory(() => {});
      });
      await tab.waitForTimeout(400);
      const box = (selector) => tab.locator(selector).first().boundingBox();
      const toolbar = await tab.getByTestId("pws-history").boundingBox();
      const row = await tab
        .getByTestId("sidebar-global-new-workspace")
        .boundingBox();
      const sidebar = await box(".sidebar");
      const checks = [];
      if (topbar) {
        const bar = await box('[data-fixture="topbar"]');
        const search = await box('[data-testid="sidebar-search"]');
        const leading = await box('[data-fixture="leading"]');
        checks.push(
          ["arrows sit in the top bar", Math.abs(toolbar.y - bar.y) < 1],
          [
            "arrows end right before Search",
            toolbar.x + toolbar.width <= search.x + 0.5 &&
              search.x - (toolbar.x + toolbar.width) < 8,
          ],
          [
            "arrows clear the sidebar button or window controls",
            toolbar.x >= leading.x + leading.width,
          ],
          [
            "no spacer in the sidebar",
            (await tab.locator(".pws-history-spacer").count()) === 0,
          ],
          ["Paseo's buttons did not move", Math.abs(row.y - rowBefore.y) < 1 && Math.abs(row.x - rowBefore.x) < 1],
        );
      } else if (chrome) {
        const chromeBox = await box('[data-fixture="chrome"]');
        const collapse = await box('[data-fixture="collapse"]');
        checks.push(
          [
            "arrows sit in the window-chrome row",
            Math.abs(toolbar.y - chromeBox.y) < 1,
          ],
          [
            "no extra row: the nav rows did not move",
            Math.abs(row.y - rowBefore.y) < 1,
          ],
          [
            "no spacer in the sidebar",
            (await tab.locator(".pws-history-spacer").count()) === 0,
          ],
          [
            "arrows clear the sidebar button",
            toolbar.x >= collapse.x + collapse.width,
          ],
        );
      } else {
        const spacer = tab.locator(".pws-history-spacer");
        checks.push(
          ["one spacer row reserves the arrows", (await spacer.count()) === 1],
          [
            "the spacer stays outside the scrolling nav",
            await spacer.evaluate(
              (node) => !node.closest('[data-testid="sidebar-nav-scroll"]'),
            ),
          ],
          [
            "arrows sit above the nav rows",
            toolbar.y + toolbar.height <= row.y + 0.5,
          ],
        );
      }
      if (!topbar)
        checks.push([
          "arrows are right-aligned in the sidebar",
          Math.abs(toolbar.x + toolbar.width - (sidebar.x + sidebar.width - 1)) <
            2,
        ]);
      // Every shape: the arrows are on screen and visible, never parked below the window.
      const viewport = tab.viewportSize();
      checks.push([
        "arrows are visible on screen",
        toolbar.y >= 0 &&
          toolbar.y + toolbar.height <= viewport.height &&
          toolbar.x >= 0 &&
          (await tab
            .getByTestId("pws-history")
            .evaluate((node) => getComputedStyle(node).visibility === "visible")),
      ]);
      for (const [name, ok] of checks) {
        if (colorScheme !== "light") break;
        console.log(`${ok ? "PASS" : "FAIL"} ${shape}: ${name}`);
        if (!ok) failures++;
      }
      if (values.out) {
        mkdirSync(values.out, { recursive: true });
        await tab.screenshot({
          path: join(values.out, `sidebar-${shape}-${colorScheme}.png`),
          clip: { x: 0, y: 0, width: 300, height: 220 },
        });
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}
assert.equal(failures, 0, `${failures} check(s) failed`);
