<img src="https://raw.githubusercontent.com/tomgrin10/paseo-switcher/main/assets/icon.png" width="80" height="80" alt="Navigator icon">

# Navigator

[![npm version](https://img.shields.io/npm/v/paseo-switcher?style=for-the-badge&color=cb3837)](https://www.npmjs.com/package/paseo-switcher)
[![npm downloads](https://img.shields.io/npm/dm/paseo-switcher?style=for-the-badge&color=cb3837)](https://www.npmjs.com/package/paseo-switcher)
[![Paseo](https://img.shields.io/badge/Paseo-0.15%20%7C%200.16%20%7C%200.17%20%7C%200.20%20%7C%200.21-8A63D2?style=for-the-badge)](https://paseo.sh/plugins/tomgrin10/switcher)
[![License](https://img.shields.io/github/license/tomgrin10/paseo-switcher?style=for-the-badge&color=2563eb)](LICENSE)

Back and forward for Paseo: arrows at the top of the sidebar retrace the workspaces, sessions, tabs, plugin pages and Settings you visited, with keys, mouse side buttons and **Go back** / **Go forward** in the Command Center too. On Paseo 0.15 to 0.19 it also adds Arc-style Ctrl+Tab workspace switching. This plugin was called Workspace Switcher; the npm package is still `paseo-switcher`.

![Switching tabs, then workspaces, then opening Settings; Back three times returns through the other workspace to both tabs, and Forward retraces the way to Settings](docs/media/history.gif)

### Ctrl+Tab on Paseo 0.15 to 0.19

Hold Ctrl and tap Tab to step through your most recently used workspaces, release Ctrl to switch. A quick Ctrl+Tab flips straight back to the previous workspace without drawing anything. Start typing while it is open to find any workspace by name, project, branch or pull request number.

![Holding Ctrl and tapping Tab to step through recent workspaces, releasing Ctrl to switch, then clicking Back at the top of the sidebar to return and Forward to go again](docs/media/switcher.gif)

Each row shows the full workspace name, project, branch, pull request with its checks and review, diff stat, unpushed commits, and what the agent is doing and for how long:

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/media/switcher-list-light.png">
  <img alt="The list: five recent workspaces with status, pull request, checks, review and diff stat" src="docs/media/switcher-list-dark.png">
</picture>

Typing filters every workspace, not only the recent ones, and marks what matched:

![Typing "api" finds two workspaces in the api project](docs/media/switcher-filter-dark.png)

Or choose the **Thumbnails** layout for a row of previews of how you left each workspace:

![The thumbnails layout: a row of workspace previews, browsed with Ctrl+Tab](docs/media/switcher-thumbnails.gif)

Recorded from the real plugin against a test daemon with sample workspaces; pull request details are sample data.

## On Paseo 0.20 and later

Paseo 0.20 has its own workspace switcher: Ctrl+Tab in the desktop app, Alt+` in a browser. On Paseo 0.20 and later this plugin steps aside and adds only [Back and forward](#back-and-forward): the arrows at the top of the sidebar, their keys, mouse side buttons, and **Go back** / **Go forward** in the Command Center. The Ctrl+Tab switcher, its layouts and **Switch workspace (Ctrl+Tab)** below apply to Paseo 0.15 to 0.19.

On 0.20 the Back and Forward keys are listed under **Navigator** in **Settings → Shortcuts**, next to Paseo's own, where you change them. Their defaults are the same as before: **Ctrl+- / Ctrl+Shift+-** on macOS and **Alt+Left / Alt+Right** elsewhere. A pair you chose in the plugin's settings on an older Paseo carries over, and **None** carries over as no keys. **Cmd+[ / Cmd+]** is Paseo's previous and next workspace on 0.20, so that choice goes back to the defaults.

## Install

Install from npm using the latest Paseo release:

```sh
paseo plugin install npm:paseo-switcher
```

Or press Install on its [plugin page](https://paseo.sh/plugins/tomgrin10/switcher).

## Use

On Paseo 0.15 to 0.19:

| Keys | Action |
| --- | --- |
| Hold Ctrl, tap Tab | Open the switcher and move forward |
| Ctrl+Shift+Tab | Move back |
| Release Ctrl | Switch to the selected workspace |
| Quick Ctrl+Tab | Go straight back to the previous workspace |
| Arrows, Enter, 1–9 | Move, switch, or jump to a row |
| Type | Filter all workspaces; the switcher then stays open until Enter or a click |
| Esc | Clear the filter, then cancel |

While the switcher is open it takes every key, so typing never triggers a Paseo shortcut. Number keys jump to a row until you type a filter; after that they search pull request numbers too. Hovering a row selects it and clicking switches to it.

The Command Center has **Switch workspace (Ctrl+Tab)** for browser tabs, where the browser keeps Ctrl+Tab for itself, and for the web UI on a phone, where a tap switches.

The switcher owns Ctrl+Tab and Ctrl+Shift+Tab. A Paseo shortcut bound to either one, such as Next tab, does not fire while the plugin is installed.

**Settings → Plugins → Navigator** sets the **Layout**, **List** (default) or **Thumbnails**, and how many recent workspaces appear, from 2 to 9 (default 5). Settings and the visit order are saved per device.

Status follows Paseo's sidebar: a turning ring while an agent runs, amber when it needs input, red when it failed, and green when it finished and you have not looked yet.

With [Follow-up](https://github.com/tomgrin10/paseo-follow-up) installed, each row also shows Follow-up's word for that workspace next to its name, such as **Needs you**, **Merge ready** or **Waiting on review**, the same word Follow-up's sidebar shows. The order never changes because of it: rows stay most recent first. Without Follow-up, or with a Follow-up or Paseo too old to publish it, the switcher looks exactly as it does without the word.

## Back and forward

The arrows at the top of the sidebar retrace the places you visited, including the selected session or tab inside a workspace. Open plugin settings from a session, press Back to return to that session, then Forward to revisit the settings page. Closed tabs are skipped; opening something new after going Back clears the forward branch.

History stays in memory for the current window and starts fresh on reload. It is separate from Ctrl+Tab's recent-workspace order.

Mouse side buttons and the Command Center's **Go back** / **Go forward** commands use the same history. The default keyboard shortcuts are **Ctrl+- / Ctrl+Shift+-** on macOS and **Alt+Left / Alt+Right** elsewhere. **Settings → Plugins → Navigator → Navigation history** changes the shortcut pair (including **Cmd+[ / Cmd+]** or **None**) and hides or shows the arrows. On Paseo 0.20 and later, change the keys in **Settings → Shortcuts** instead. Turn **Back and forward** off to disable the feature entirely: no arrows, shortcuts, mouse side-button handling or Go back / Go forward commands, and no history is recorded. Those keys and buttons then reach Paseo unchanged.

For a Logitech mouse on macOS, if the built-in Back/Forward assignments do nothing, create an app-specific **Paseo** profile in Logi Options+. Assign the side buttons to **Keyboard shortcut → Ctrl+-** and **Ctrl+Shift+-**, and select that same shortcut pair in the plugin. This uses Control, not Command. The plugin also accepts raw mouse buttons and BrowserBack/BrowserForward key events; native macOS commands that never reach the app need the shortcut mapping.

The plugin's navigation code executes inside your local Paseo app even when you install it on a remote host. Back/forward does not make a plugin RPC to that host. Opening uncached workspace content may still require Paseo to load it from the host.

The arrows stay mounted independently of Paseo's routed sidebar and keep their position while a workspace loads. Plugin availability still follows its host installation: replacing the host connection, reloading or disabling the plugin can reinstall or remove its client UI.

## How it stays fast

A quick tap does no drawing at all, only a click on the previous workspace. The list draws in about 2 ms and takes no thumbnails, and filtering redraws it in a few milliseconds per key. Navigation history observes route and tab changes without watching streamed chat content. Thumbnails are not live copies of the app: in that layout, while you stay in a workspace, the plugin rasterizes a small image of it when the browser is idle, and never during the two seconds after a switch. The strip itself is about 40 elements and draws in a few milliseconds. The end-to-end suite checks these budgets, along with the claim that normal sidebar switching is no slower with the plugin on. See [TESTING.md](TESTING.md).

## Limits

- The plugin reads Paseo's page structure, which is not a public plugin API, so a new Paseo version can break parts of it until it gets an update. It is tested on Paseo 0.15, 0.16, 0.17, 0.20 and 0.21.
- It runs in the desktop app and the web UI, and does nothing on iOS and Android.
- In the Thumbnails layout, a workspace shows "No preview yet" until you have opened it once. Previews are kept across reloads in the app's local storage (the 12 most recent).
- The switcher lists the workspaces of the host you are on. Recent workspaces from another host keep their sidebar name but show no details.
- Terminals, embedded previews and images loaded from the web appear blank in thumbnails.

## Development

```sh
npm ci
npm run verify                  # typecheck and unit tests
paseo plugin install .
npm run e2e -- --reload         # behavior and performance against a throwaway daemon (see TESTING.md)
npm run media                   # README media, against a daemon with sample workspaces
```

The end-to-end suite and media script drive Paseo's web UI in headless Chromium and log in with the daemon's local credential, so they need a running daemon but no password. Set `E2E_ORIGIN` and `PASEO_HOME` to run them against an isolated test daemon instead of your own. [TESTING.md](TESTING.md) explains every check.

<!-- other-plugins:start (generated from paseo-plugin-kit's other-plugins/plugins.mjs; refresh with `npm run readme:other-plugins`) -->

<!-- prettier-ignore-start -->

## Other plugins

| | Plugin | What it does |
| --- | --- | --- |
| <a href="https://paseo.sh/plugins/tomgrin10/attach-secrets"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-attach-secrets/main/assets/icon.png" width="32" height="32" alt=""></a> | [Attach Secrets](https://paseo.sh/plugins/tomgrin10/attach-secrets) | Give an agent a key or password without pasting it into the chat. |
| <a href="https://paseo.sh/plugins/tomgrin10/edit-messages"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-edit-messages/main/assets/icon.png" width="32" height="32" alt=""></a> | [Changed my mind](https://paseo.sh/plugins/tomgrin10/edit-messages) | Edit and delete messages you already sent; the agent gets a short correction. |
| <a href="https://paseo.sh/plugins/tomgrin10/defer"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-defer/main/assets/icon.png" width="32" height="32" alt=""></a> | [Defer](https://paseo.sh/plugins/tomgrin10/defer) | Send a message to an agent later: after a delay, at a set time, or when your usage resets. |
| <a href="https://paseo.sh/plugins/tomgrin10/dictation"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-dictation/main/assets/icon.png" width="32" height="32" alt=""></a> | [Dictation](https://paseo.sh/plugins/tomgrin10/dictation) | Dictate with a local model, and never lose a recording. |
| <a href="https://paseo.sh/plugins/tomgrin10/follow-up"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-follow-up/main/assets/icon.png" width="32" height="32" alt=""></a> | [Follow-up](https://paseo.sh/plugins/tomgrin10/follow-up) | Every agent, one inbox: what all your agents need from you, ranked. |
| <a href="https://paseo.sh/plugins/tomgrin10/voice"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-by-voice/main/assets/icon.png" width="32" height="32" alt=""></a> | [Paseo by voice](https://paseo.sh/plugins/tomgrin10/voice) | Talk with one of your agents in the ChatGPT or Claude app, when your hands are busy. |
| <a href="https://paseo.sh/plugins/tomgrin10/slack"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-slack/main/assets/icon.png" width="32" height="32" alt=""></a> | [Paseo for Slack](https://paseo.sh/plugins/tomgrin10/slack) | Write to your agents from Slack, and get their answers in the thread. |
| <a href="https://paseo.sh/plugins/tomgrin10/send-to-paseo"><img src="https://raw.githubusercontent.com/tomgrin10/send-to-paseo/main/plugin/assets/icon.png" width="32" height="32" alt=""></a> | [Send to Paseo](https://paseo.sh/plugins/tomgrin10/send-to-paseo) | Start an agent on the GitHub or Graphite pull request you're looking at. |
| <a href="https://paseo.sh/plugins/tomgrin10/smart-session"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-smart-session/main/assets/icon.png" width="32" height="32" alt=""></a> | [Smart Session](https://paseo.sh/plugins/tomgrin10/smart-session) | See when your plan runs out, and let agents compact themselves at a safe point. |
| <a href="https://paseo.sh/plugins/tomgrin10/transcript-search"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-transcript-search/main/assets/icon.png" width="32" height="32" alt=""></a> | [Transcript Search](https://paseo.sh/plugins/tomgrin10/transcript-search) | Find what was said in any past session, on every connected host. |
| <a href="https://paseo.sh/plugins/tomgrin10/transfer"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-transfer/main/assets/icon.png" width="32" height="32" alt=""></a> | [Transfer](https://paseo.sh/plugins/tomgrin10/transfer) | Copy or move a workspace to another host, with its history and conversations. |
| <a href="https://paseo.sh/plugins/tomgrin10/vitals"><img src="https://raw.githubusercontent.com/tomgrin10/paseo-vitals/main/assets/icon.png" width="32" height="32" alt=""></a> | [Vitals](https://paseo.sh/plugins/tomgrin10/vitals) | CPU, RAM and disk meters, and how much memory each agent uses. |

<!-- prettier-ignore-end -->

<!-- other-plugins:end -->

## License

[MIT](LICENSE) © 2026 Tom Gringauz.
