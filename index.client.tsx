import type { PluginClientContext } from "@getpaseo/plugin/client";
import { Platform } from "react-native";
import { contribute as contributeWith } from "./client/contribute";
import { makeBackForwardSettings, makeSettings } from "./client/settings";
import { installSwitcher, navigateToWorkspace } from "./client/switcher";
import { installHistory } from "./client/web";

export default function contribute(client: PluginClientContext) {
  const g = globalThis as any;
  return contributeWith(client, {
    web: Platform.OS === "web",
    mac: /Mac|iPhone|iPad/.test(g.navigator?.platform ?? ""),
    savedShortcut: readSavedShortcut(g),
    installSwitcher: () => installSwitcher(client.paseo),
    installBackForward: () => installHistory(navigateToWorkspace, { paseoShortcuts: true }),
    switcherSettings: makeSettings,
    backForwardSettings: makeBackForwardSettings,
  });
}

/** The Back / forward shortcuts choice an older Paseo saved (client/web.ts SHORTCUT_KEY). */
function readSavedShortcut(g: any): unknown {
  try {
    return JSON.parse(g.localStorage?.getItem("paseo-switcher:history-shortcut") ?? "null");
  } catch {
    return null;
  }
}
