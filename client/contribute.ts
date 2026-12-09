import type { PluginClientContext } from "@getpaseo/plugin/client";
import type { ComponentType } from "react";
import type { Switcher } from "./switcher";
import type { HistoryControls } from "./web";

/**
 * Paseo 0.20 added its own workspace switcher (Ctrl+Tab on desktop, Alt+` on web) in the same
 * release as plugin shortcuts (`addAction` / `addKeybinding`). The shortcut API is how this plugin
 * tells the two apart, so it never reads a version number. The 0.15 types in devDependencies do not
 * have these methods, hence the local shape.
 */
interface ShortcutApi {
  addAction(action: {
    id: string;
    title: string;
    icon?: string;
    context: "global";
    run?(): void;
  }): () => void;
  addKeybinding(binding: { action: string; combo: string; id?: string }): () => void;
  addCommandCenterItem(item: { id: string; action: string; keywords?: readonly string[] }): () => void;
}

export function paseoHasOwnSwitcher(client: unknown): boolean {
  const api = client as Partial<ShortcutApi> | null;
  return typeof api?.addAction === "function" && typeof api?.addKeybinding === "function";
}

/** Paseo 0.20's own keys near Back and Forward: previous/next workspace, its switcher, tabs. */
export const PASEO_KEYS = new Set([
  "Cmd+[", "Cmd+]", "Ctrl+[", "Ctrl+]", "Alt+[", "Alt+]",
  "Ctrl+Tab", "Ctrl+Shift+Tab", "Alt+`", "Alt+Shift+`",
  "Cmd+Shift+[", "Cmd+Shift+]", "Alt+Shift+[", "Alt+Shift+]",
]);

const PAIRS: Record<string, { back: string; forward: string }> = {
  "alt-arrows": { back: "Alt+ArrowLeft", forward: "Alt+ArrowRight" },
  "ctrl-minus": { back: "Ctrl+-", forward: "Ctrl+Shift+-" },
  "cmd-brackets": { back: "Cmd+[", forward: "Cmd+]" },
};

/**
 * Default keys for Back and Forward on Paseo 0.20+; users change them in Settings → Shortcuts.
 * `saved` is the pair chosen in this plugin's settings on an older Paseo, carried over: "none" means
 * no keys, a pair Paseo does not use itself stays, and anything else (Cmd+[ is Paseo's previous
 * workspace, or nothing saved) gets Ctrl+- / Ctrl+Shift+- on macOS and Alt+Left / Alt+Right elsewhere.
 */
export function backForwardCombos(mac: boolean, saved?: unknown): { back: string; forward: string } | null {
  if (saved === "none") return null;
  const pick = typeof saved === "string" ? PAIRS[saved] : undefined;
  if (pick && !PASEO_KEYS.has(pick.back) && !PASEO_KEYS.has(pick.forward)) return pick;
  return PAIRS[mac ? "ctrl-minus" : "alt-arrows"];
}

export interface ContributeDeps {
  /** Desktop app or web UI; the plugin does nothing on iOS and Android. */
  web: boolean;
  mac: boolean;
  /** The Back / forward shortcuts choice saved by this plugin on an older Paseo, if any. */
  savedShortcut?: unknown;
  installSwitcher(): Switcher;
  /** Back and forward alone, with Paseo running the keys (Paseo 0.20+). */
  installBackForward(): HistoryControls;
  switcherSettings(switcher: Switcher): ComponentType<any>;
  backForwardSettings(history: HistoryControls): ComponentType<any>;
}

const SETTINGS_ITEM = {
  id: "switcher-settings",
  title: "Navigator: settings",
  icon: "Settings",
  keywords: ["navigator", "workspace", "switcher", "back", "forward", "history"],
  context: "global" as const,
  onSelect({ openSettings }: { openSettings(id: string): void }) {
    openSettings("switcher");
  },
};

export function contribute(client: PluginClientContext, deps: ContributeDeps): () => void {
  // Ctrl+Tab only reaches the page in the desktop app (and the web app outside a browser tab).
  if (!deps.web) return () => {};
  return paseoHasOwnSwitcher(client)
    ? contributeBackForward(client, client as unknown as ShortcutApi, deps)
    : contributeSwitcher(client, deps);
}

/** Paseo 0.20+: Paseo's switcher handles Ctrl+Tab; this plugin adds Back and Forward only. */
function contributeBackForward(
  client: PluginClientContext,
  shortcuts: ShortcutApi,
  deps: ContributeDeps,
): () => void {
  const history = deps.installBackForward();
  const combos = backForwardCombos(deps.mac, deps.savedShortcut);
  // The actions, their keys and Command Center rows exist only while Back and forward is on.
  let removeActions: Array<() => void> = [];
  const sync = (enabled: boolean) => {
    for (const remove of removeActions) remove();
    removeActions = enabled
      ? [
          shortcuts.addAction({
            id: "history.back",
            title: "Go back",
            icon: "ArrowLeft",
            context: "global",
            run: () => history.back(),
          }),
          shortcuts.addAction({
            id: "history.forward",
            title: "Go forward",
            icon: "ArrowRight",
            context: "global",
            run: () => history.forward(),
          }),
          ...(combos
            ? [
                shortcuts.addKeybinding({ action: "history.back", combo: combos.back }),
                shortcuts.addKeybinding({ action: "history.forward", combo: combos.forward }),
              ]
            : []),
          shortcuts.addCommandCenterItem({
            id: "history-back",
            action: "history.back",
            keywords: ["history", "navigation", "previous"],
          }),
          shortcuts.addCommandCenterItem({
            id: "history-forward",
            action: "history.forward",
            keywords: ["history", "navigation", "next"],
          }),
        ]
      : [];
  };
  sync(history.getEnabled());
  const stopSyncing = history.onEnabledChange(sync);
  const removers = [
    client.addSettingsScreen({
      id: "switcher",
      title: "Navigator",
      icon: "GalleryHorizontal",
      Component: deps.backForwardSettings(history),
    }),
    client.addCommandCenterItem(SETTINGS_ITEM),
  ];
  return () => {
    stopSyncing();
    // Command Center rows and keys go before the actions they point at.
    for (const remove of [...removers, ...removeActions.reverse()]) remove();
    history.dispose();
  };
}

/** Paseo 0.15 to 0.19: the full switcher, unchanged. */
function contributeSwitcher(client: PluginClientContext, deps: ContributeDeps): () => void {
  const switcher = deps.installSwitcher();
  // Go back / Go forward exist only while back and forward is on (a setting).
  let removeHistoryCommands: Array<() => void> = [];
  const syncHistoryCommands = (enabled: boolean) => {
    for (const remove of removeHistoryCommands) remove();
    removeHistoryCommands = enabled
      ? [
          client.addCommandCenterItem({
            id: "history-back",
            title: "Go back",
            icon: "ArrowLeft",
            keywords: ["history", "navigation", "previous"],
            context: "global",
            onSelect() {
              switcher.history.back();
            },
          }),
          client.addCommandCenterItem({
            id: "history-forward",
            title: "Go forward",
            icon: "ArrowRight",
            keywords: ["history", "navigation", "next"],
            context: "global",
            onSelect() {
              switcher.history.forward();
            },
          }),
        ]
      : [];
  };
  syncHistoryCommands(switcher.history.getEnabled());
  const stopSyncing = switcher.history.onEnabledChange(syncHistoryCommands);
  const removers = [
    client.addSettingsScreen({
      id: "switcher",
      title: "Navigator",
      icon: "GalleryHorizontal",
      Component: deps.switcherSettings(switcher),
    }),
    client.addCommandCenterItem({
      id: "switch-workspace",
      title: "Switch workspace (Ctrl+Tab)",
      icon: "GalleryHorizontal",
      keywords: ["workspace", "switch", "recent", "tab", "arc"],
      context: "global",
      onSelect() {
        switcher.open();
      },
    }),
    client.addCommandCenterItem({
      ...SETTINGS_ITEM,
      keywords: ["navigator", "workspace", "switcher", "limit", "recent", "back", "forward"],
    }),
  ];
  return () => {
    stopSyncing();
    for (const remove of [...removers, ...removeHistoryCommands]) remove();
    switcher.dispose();
  };
}
