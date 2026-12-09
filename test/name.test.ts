import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { contribute } from "../client/contribute.ts";

// The plugin shows as "Navigator" (Back and Forward on Paseo 0.20, plus the Ctrl+Tab switcher on 0.15 to 0.19).
// Its id, npm package, settings screen id and stored keys stay "paseo-switcher"/"switcher" so installs update in place.
const manifest = JSON.parse(readFileSync(new URL("../paseo-plugin.json", import.meta.url), "utf8"));
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

function host(shortcuts: boolean) {
  const live = new Map<string, any>();
  const add = (kind: string) => (item: any) => {
    live.set(`${kind}:${item.id ?? item.action}`, item);
    return () => live.delete(`${kind}:${item.id ?? item.action}`);
  };
  const client: any = { paseo: {}, addSettingsScreen: add("settings"), addCommandCenterItem: add("command") };
  if (shortcuts) {
    client.addAction = add("action");
    client.addKeybinding = add("key");
  }
  return { client, live };
}

const history = {
  back() {}, forward() {}, matchesKey: () => false, handleKey: () => false,
  getShortcut: () => "none" as const, setShortcut() {}, getButtons: () => true, setButtons() {},
  getEnabled: () => true, setEnabled() {}, onEnabledChange: () => () => {}, dispose() {},
};
const deps: any = {
  web: true,
  mac: false,
  installSwitcher: () => ({ history, open() {}, dispose() {} }),
  installBackForward: () => history,
  switcherSettings: () => () => null,
  backForwardSettings: () => () => null,
};

test("the plugin shows as Navigator, with its id and package unchanged", () => {
  assert.equal(manifest.name, "Navigator");
  assert.equal(manifest.id, "paseo-switcher");
  assert.equal(pkg.name, "paseo-switcher");
});

test("the plugin page leads with Back and Forward and says what it does on Paseo 0.20", () => {
  assert.equal(manifest.media[0], "docs/media/history.gif");
  const first = manifest.description.split(/(?<=\.)\s/)[0];
  assert.match(first, /back and forward/i);
  assert.doesNotMatch(first, /0\.15|Ctrl\+Tab/, "the first sentence is what every Paseo, 0.20 included, gets");
});

test("settings screen and Command Center entry say Navigator on every Paseo, ids unchanged", () => {
  for (const shortcuts of [true, false]) {
    const { client, live } = host(shortcuts);
    contribute(client, deps);
    assert.equal(live.get("settings:switcher").title, "Navigator");
    assert.equal(live.get("command:switcher-settings").title, "Navigator: settings");
    assert.ok(live.get("command:switcher-settings").keywords.includes("navigator"));
  }
});
