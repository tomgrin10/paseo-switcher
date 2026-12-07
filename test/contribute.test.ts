import assert from "node:assert/strict";
import { test } from "node:test";
import { backForwardCombos, contribute, PASEO_KEYS, paseoHasOwnSwitcher } from "../client/contribute.ts";

// A fake host that records what the plugin adds and removes. `shortcuts` makes it a Paseo 0.20+
// host (addAction / addKeybinding), which is also the release that ships Paseo's own switcher.
function fakeHost(shortcuts: boolean) {
  const live = new Map<string, any>();
  const add = (kind: string) => (item: any) => {
    const key = `${kind}:${item.id ?? item.action}`;
    assert.ok(!live.has(key), `${key} added twice`);
    live.set(key, item);
    return () => {
      assert.ok(live.delete(key), `${key} removed twice`);
    };
  };
  const client: any = {
    paseo: {},
    addSettingsScreen: add("settings"),
    addCommandCenterItem: add("command"),
  };
  if (shortcuts) {
    client.addAction = add("action");
    client.addKeybinding = add("key");
  }
  return { client, live };
}

function fakeHistory() {
  let enabled = true;
  const listeners = new Set<(on: boolean) => void>();
  const calls: string[] = [];
  return {
    calls,
    back: () => calls.push("back"),
    forward: () => calls.push("forward"),
    matchesKey: () => false,
    handleKey: () => false,
    getShortcut: () => "none" as const,
    setShortcut() {},
    getButtons: () => true,
    setButtons() {},
    getEnabled: () => enabled,
    setEnabled(value: boolean) {
      enabled = value;
      for (const listener of listeners) listener(value);
    },
    onEnabledChange(listener: (on: boolean) => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose: () => calls.push("dispose"),
  };
}

function deps(installed: string[], options: { web?: boolean; mac?: boolean; saved?: unknown } = {}) {
  const history = fakeHistory();
  const switcher = {
    history,
    open: () => installed.push("open"),
    getLimit: () => 5,
    setLimit() {},
    getLayout: () => "list" as const,
    setLayout() {},
    dispose: () => installed.push("switcher disposed"),
  };
  return {
    history,
    deps: {
      web: options.web ?? true,
      mac: options.mac ?? false,
      savedShortcut: options.saved,
      installSwitcher() {
        installed.push("switcher");
        return switcher;
      },
      installBackForward() {
        installed.push("back-forward");
        return history;
      },
      switcherSettings: () => () => null,
      backForwardSettings: () => () => null,
    },
  };
}

test("only a host with the shortcut API counts as having Paseo's own switcher", () => {
  assert.equal(paseoHasOwnSwitcher(fakeHost(true).client), true);
  assert.equal(paseoHasOwnSwitcher(fakeHost(false).client), false);
  assert.equal(paseoHasOwnSwitcher({ addAction() {} }), false);
  assert.equal(paseoHasOwnSwitcher(null), false);
});

test("Paseo 0.20+: only Back and Forward mount, with keys through Paseo's Shortcuts", () => {
  const { client, live } = fakeHost(true);
  const installed: string[] = [];
  const { deps: d, history } = deps(installed);
  const dispose = contribute(client, d);
  assert.deepEqual(installed, ["back-forward"], "the switcher itself never installs");
  assert.deepEqual([...live.keys()].sort(), [
    "action:history.back",
    "action:history.forward",
    "command:history-back",
    "command:history-forward",
    "command:switcher-settings",
    "key:history.back",
    "key:history.forward",
    "settings:switcher",
  ]);
  assert.ok(!live.has("command:switch-workspace"), "no Switch workspace command");
  assert.equal(live.get("command:history-back").action, "history.back");
  assert.equal(live.get("key:history.back").combo, "Alt+ArrowLeft");
  assert.equal(live.get("key:history.forward").combo, "Alt+ArrowRight");
  live.get("action:history.back").run();
  live.get("action:history.forward").run();
  assert.deepEqual(history.calls, ["back", "forward"]);

  // Turning Back and forward off removes the actions, their keys and commands; on brings them back.
  history.setEnabled(false);
  assert.deepEqual([...live.keys()].sort(), ["command:switcher-settings", "settings:switcher"]);
  history.setEnabled(true);
  assert.ok(live.has("key:history.back"));

  dispose();
  assert.equal(live.size, 0);
  assert.deepEqual(history.calls.slice(-1), ["dispose"]);
});

test("Paseo 0.20+ on macOS binds Ctrl+- / Ctrl+Shift+-", () => {
  const { client, live } = fakeHost(true);
  contribute(client, deps([], { mac: true }).deps);
  assert.equal(live.get("key:history.back").combo, "Ctrl+-");
  assert.equal(live.get("key:history.forward").combo, "Ctrl+Shift+-");
});

test("default Back/Forward keys never take a key Paseo 0.20 binds itself", () => {
  for (const mac of [true, false])
    for (const saved of [undefined, "alt-arrows", "ctrl-minus", "cmd-brackets", "junk"])
      for (const combo of Object.values(backForwardCombos(mac, saved)!)) assert.ok(!PASEO_KEYS.has(combo), combo);
});

test("the shortcut chosen on an older Paseo carries over", () => {
  // None: Go back and Go forward exist, with no keys.
  const off = fakeHost(true);
  contribute(off.client, deps([], { saved: "none" }).deps);
  assert.ok(off.live.has("action:history.back"));
  assert.ok(!off.live.has("key:history.back") && !off.live.has("key:history.forward"));
  // A pick Paseo does not use itself becomes the default, here on Linux whose default is Alt+arrows.
  const kept = fakeHost(true);
  contribute(kept.client, deps([], { saved: "ctrl-minus" }).deps);
  assert.equal(kept.live.get("key:history.back").combo, "Ctrl+-");
  assert.equal(kept.live.get("key:history.forward").combo, "Ctrl+Shift+-");
  // Cmd+[ is Paseo's previous workspace, so it falls back to the platform default.
  const taken = fakeHost(true);
  contribute(taken.client, deps([], { saved: "cmd-brackets", mac: true }).deps);
  assert.equal(taken.live.get("key:history.back").combo, "Ctrl+-");
  assert.equal(taken.live.get("key:history.forward").combo, "Ctrl+Shift+-");
});

test("older Paseo: everything mounts as before", () => {
  const { client, live } = fakeHost(false);
  const installed: string[] = [];
  const { deps: d } = deps(installed);
  const dispose = contribute(client, d);
  assert.deepEqual(installed, ["switcher"]);
  assert.deepEqual([...live.keys()].sort(), [
    "command:history-back",
    "command:history-forward",
    "command:switch-workspace",
    "command:switcher-settings",
    "settings:switcher",
  ]);
  live.get("command:switch-workspace").onSelect();
  assert.ok(installed.includes("open"));
  dispose();
  assert.equal(live.size, 0);
  assert.ok(installed.includes("switcher disposed"));
});

test("iOS and Android: nothing mounts on either Paseo", () => {
  for (const shortcuts of [true, false]) {
    const { client, live } = fakeHost(shortcuts);
    const installed: string[] = [];
    contribute(client, deps(installed, { web: false }).deps)();
    assert.equal(live.size, 0);
    assert.deepEqual(installed, []);
  }
});
