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
    installSwitcher: () => installSwitcher(client.paseo),
    installBackForward: () => installHistory(navigateToWorkspace, { paseoShortcuts: true }),
    switcherSettings: makeSettings,
    backForwardSettings: makeBackForwardSettings,
  });
}
