# Repository instructions

## Project

- This is the Paseo plugin `paseo-switcher`, shown to users as **Navigator** (Tom, 2026-12-09): Back and forward on every Paseo, plus the Arc-style Ctrl+Tab workspace switcher on Paseo 0.15 to 0.19. Only the shown name changed: the plugin id and npm package `paseo-switcher`, the repo name, the settings screen id `switcher`, the Command Center ids and every `paseo-switcher:*` storage key stay as they are so installs update in place with their settings. `test/name.test.ts` holds both.
- Keep `paseo-plugin.json`, `package.json`, the README compatibility badge, and install commands aligned.
- `requirements.paseo` is `>=0.15.0` with no upper bound (Tom, 2026-11-19, Q104). Paseo refuses a plugin on any version outside the range, prereleases included (it accepts a version when the version or its stable core satisfies the range), so a ceiling like `<0.17.0` kept the switcher off Paseo 0.17.0-beta.1 entirely. Page-structure drift degrades the switcher (strip or history stops working) without breaking Paseo, so a new Paseo minor loads it at once; run both e2e suites on each new minor's first beta, fix what drifted, and add the minor to the README badge. `test/compat.test.ts` applies Paseo's rule to the manifest.
- Read the current plugin docs at <https://paseo.sh/docs/plugins> and <https://paseo.sh/docs/plugins/reference> before changing runtime code.

## Code boundaries

- `index.client.tsx` supplies the real installers; `client/contribute.ts` decides what mounts (unit tested in `test/contribute.test.ts`). On web and desktop only.
- Paseo 0.20 ships its own workspace switcher (Ctrl+Tab desktop, Alt+` web) in the same release as plugin shortcuts. A host with `client.addAction` and `client.addKeybinding` (`paseoHasOwnSwitcher`) gets Back and forward only: `installHistory(navigateToWorkspace, { paseoShortcuts: true })`, the actions `history.back` / `history.forward` with default keys from `backForwardCombos` (the pair saved on an older Paseo carries over, "none" registers no keys, a pair in `PASEO_KEYS` falls back to the platform default), their Command Center rows, and a settings screen with just the on/off and arrows switches. The switcher, its key getters (`claimKeys`), Switch workspace and the shortcut-pair setting never install there. Older hosts mount exactly as before. Feature-detect; never read a version or require 0.20.
- `client/model.ts` is pure ordering logic with unit tests. `client/switcher.ts` is the DOM adapter: keyboard handling, the strip, and thumbnails. `client/history.ts` owns chronological history independently of MRU; `client/web.ts` observes and restores routes and focused tabs and mounts the arrows; `client/sidebar-header.ts` decides which sidebar row holds them. `client/settings.tsx` is the settings screen.
- `client/switcher.ts` reads Paseo's page structure, which is not a public plugin API. Every selector and route it relies on is listed at the top of that file, so check them on each new Paseo minor.
- The history arrows sit in the sidebar's window-chrome row (traffic lights and sidebar button) when there is one, and a spacer row is added only when there is none (plain web, Windows/Linux). `client/sidebar-header.ts` finds that row as the element right before the nav block, where the nav block is `sidebar-nav-scroll` on 0.17+ and the nav group itself on 0.15/0.16, and it must be at least 28px high (0.17's 8px drag strip is not a row). On 0.17.0-beta.1 the old "previous sibling of the nav group" lookup found nothing inside the new scroller and put the arrows on a line of their own. `test/sidebar-header.test.ts` and `npm run e2e:header` hold each version's desktop and web shape; add the next version's shape when the sidebar header changes.
- Paseo 0.21 moved Search and New workspace out of the nav rows into 26px icon buttons in the sidebar's top bar, on desktop and plain web alike, and removed the sessions row. A New workspace narrower than `MAX_ICON_BUTTON_WIDTH` is that icon button: `findTopBar` takes the first ancestor at least one row high as the bar and the box holding Paseo's buttons as `end`, and the arrows end right before it. On 1.4.2 the old lookup put the spacer inside that horizontal bar, where it was 0px wide, `position()` gave up silently and the toolbar sat unpositioned below the window, so the arrows vanished on 0.21.
- Invariant: the arrows are placed, kept at their last good place, or floating; never unpositioned. `position()` returns false when its anchor can't be measured and `mount()` then falls back; the spacer is only inserted into a column; the toolbar is `visibility:hidden` until something positions it. `npm run e2e:header` checks every shape for "arrows are visible on screen", and an unknown shape (`findTopBar` returns null) keeps the last good place instead of guessing.
- Workspace data comes from Paseo's public SDK, never the page: `paseo.workspaces.list({ subscribe: {} })` once at install, then pushed `workspace_update`s (`client/model.ts`: `workspaceMap`, `applyWorkspaceUpdate`). If the host refuses the subscription, opening the switcher falls back to a fresh `list()` when the data is over 5 s old. The same path runs on 0.15, 0.16 and 0.17.
- A workspace's status is the host's own bucket (`toWorkspaceInfo`), never derived from agents, rows or timeline items; `test/workspaces.test.ts` holds the invariant. When the switcher and Paseo's sidebar disagree, check the server's `status` first: a "Finished" for an errored agent means the server never raised `attentionReason: "error"` (2026-11-11: a demo agent's invalid timeline item did exactly that, and the sidebar showed the same green dot).
- Known difference from Paseo's sidebar: the sidebar shows a "done" workspace as running while a create from that window is still pending, or while that client sees live agent activity the server hasn't reported yet. The SDK descriptor doesn't carry that; Paseo 0.16 exposes it only to React surfaces as `PluginWorkspaceSnapshot.indicator`. `toWorkspaceInfo` prefers `indicator` when a source supplies it, but switcher data must never depend on a mounted surface.
- Follow-up's word on a row ("Needs you", "Merge ready") comes from Follow-up's documented workspace metadata entry `follow-up.state` = `{ v: 1, label, tone }` in the same descriptors (`parseFollowState`), never from an RPC, a server entry or the page. It is drawn only while Follow-up's client marker `globalThis[Symbol.for("paseo.follow-up.state")]` is `{ v: 1 }` (`followUpLoaded`, read on every render), because metadata outlives a disabled or uninstalled Follow-up and travels with a moved workspace. Anything else (no metadata on an older Paseo, a newer `v`, a bad shape) draws nothing, and the word never reorders rows: Ctrl+Tab stays most recent first. An error-tone word is not drawn on a row whose own status is Failed (it would repeat it); it stays when Paseo shows no failure. `test/follow-state.test.ts` holds it: without Follow-up the switcher is exactly as before.
- Layout, count, history and the recent-workspace order stay in this plugin's own `localStorage` keys. Paseo 0.16's `defineSettings({ scope: "device" })` was considered and skipped (2026-11-11): on web it stores in the same `localStorage` (AsyncStorage, under Paseo's private `@paseo:plugin-device-settings:` key), and only the `useSettings` hook in a mounted surface can read it. The switcher reads these values on Ctrl+Tab with no surface mounted, so adopting it would mean reading Paseo's private key or keeping two copies of each value on the same device, with no gain for the user. Revisit if Paseo adds an imperative client settings read.
- Type-to-find matches literal text before layout conversions. Capture physical keys through the original keyboard getters (host shortcut shielding hides `code`); paste, IME and unexplained edits invalidate capture until empty. Hebrew/Russian tables are fallbacks, never a replacement for physical capture. Keep the copied layout module source header.
- Thumbnail strip sizing is `client/strip.ts` (`stripFit`), unit tested: every card when they fit, otherwise whole cards plus a fixed peek, never a card cut at the edge. Thumbnails persist across reloads as SVG source in IndexedDB (`client/previews.ts`, capped by count and bytes); a canvas cannot be read back, so never try to store pixels. e2e B4c/B4d hold it.
- Navigation observation only schedules work; never snapshot thumbnails or measure layouts on a navigation path. Thumbnail work happens only in idle time, outside the quiet period after a switch. See the performance checks in `TESTING.md`.
- Paseo supplies the SDK, React, React Native, TanStack Query, and Zod at runtime. Keep those packages in `devDependencies`.
- Never commit credentials, daemon state, logs, test artifacts, or local paths.

## Verification and release

- Release permission (Tom, 2026-12-08: "Please don't release minor version before me approving the release notes in an rc" / "patch versions are fine, I trust you"). Features and fixes ship as betas by default; betas need no ask. A minor or major stable (`X.Y.0`, npm `latest`) ships only after an rc (`X.Y.0-rc.N`) carried its final curated notes, was installed, and Tom approved those notes: cut the rc, install it, tell him, and wait. His OK naming the version is not enough on its own; never infer it from a plan. A patch (fixes only) needs no per-version ask: beta first, then tell Tom it shipped. A hotfix is a patch too and needs no ask either (Tom, 2026-12-05: "If it's not that hard I give you perms to release a patch by yourself"); it may skip its own beta when the fixed code already ran live in a beta. Tell Tom after it ships. For this directory-installed plugin, installing merged main on Tom's VM counts as a beta.
- **Betas.** Tag `vX.Y.Z-beta.N` after bumping `package.json` and its lockfile to that version. `publish-npm.yml` publishes any version containing `-` with `--tag beta` (`scripts/check-dist-tag.mjs`), then verifies after publishing, on the retry path too, that the expected dist-tag points at the version and that a prerelease is never `latest`. Mark the GitHub release as a prerelease (`gh release create vX.Y.Z-beta.N --prerelease --latest=false`). `test/release-channel.test.ts` guards the publish command and the post-publish check.
- Pull requests and `main` run `npm run verify` and `npm pack --dry-run` in CI (`.github/workflows/verify.yml`). Check them with `gh pr checks`.
- Run `npm ci`, `npm run verify`, and `npm pack --dry-run` after changes. Run `npm run e2e -- --reload` against a throwaway daemon before a release (see `TESTING.md`). The browser suites refuse to run against your own daemon.
- Do not restart the Paseo daemon. Use `paseo plugin reload paseo-switcher` for an installed development copy.
- Publish only from a clean `main`, after confirming the packed file list and auditing it for secrets.
- Tag the exact release commit as `vX.Y.Z` (or `vX.Y.Z-beta.N`) and push the tag. `.github/workflows/publish-npm.yml` verifies that the tag matches `package.json`, reruns the release checks, inspects the package, and publishes through npm Trusted Publishing. Do not run `npm publish` manually except to bootstrap the package or recover from a diagnosed workflow failure.
- Wait for the publish workflow and npm registry propagation before creating the GitHub release and updating an installed copy. Never move a published tag.

## Release notes

Every GitHub release, betas included, shows real notes in one shape across Tom's plugins. `scripts/release-notes.mjs`
(identical in each repo; keep the copies in sync) builds the body and the publish workflow creates the release with it:

```
<summary or "## What's new in X.Y.Z-beta.N">

### New        what a user can now do
### Improved   what got better
### Fixed      what stopped going wrong

## Install     the command for that channel, the Paseo minimum
```

- **Betas** are generated: the titles of the PRs merged since the previous tag, grouped by their prefix (`feat` is New,
  `fix` is Fixed, anything else user-visible is Improved). `docs`, `chore`, `ci`, `test`, `refactor` and `build`
  PRs, bots, merge lines and raw commit text never appear. So write PR titles as a sentence a user can read:
  `fix: remember which Follow-up plugin id answered`. No PR numbers, no em dashes.
- **Stable and rc** are curated: add `release-notes/<version>.md` (an rc uses its final version's file) before tagging. One
  summary sentence, then `### New`, `### Improved`, `### Fixed` with plain-words bullets for the person using the plugin,
  grouped by what they get and merged across every beta since the last stable. Omit empty groups. The publish workflow
  runs `node scripts/release-notes.mjs --check <tag>` first and fails a stable or rc tag that has no file, before anything
  is published.
- Releases that already exist: edit the body with `gh release edit <tag> --notes-file <file>`. Never touch the tag, assets
  or the prerelease/latest flags. In-app What's new popups stay major-only; this is GitHub only.
- `node --test scripts/release-notes.test.mjs` covers the generator and runs in `verify`.

## Public repo: no real identifiers

This repository is public, and so is everything built from it: npm packages, release files, PR and issue text. A name that lands in a commit stays in git history and in every published package, and removing it later takes a history rewrite, npm unpublishes and GitHub Support. Keep real-world identifiers out of everything you write here.

- **Never write** the developer's employer or its domain, GitHub org or repo names, Slack or Linear workspace URLs, cloud project, service, registry or deploy-label names, customer names, colleagues' GitHub logins, work email addresses, real machine hostnames, or absolute home paths. This covers code, defaults, tests, fixtures, docs, screenshots, commit messages, PR titles and descriptions, review replies and issues.
- **Use fictional stand-ins:** org `example`, repo `example/app`, project `acme`, host `dev-box`, email `alice@example.com`, path `/home/user`. Ticket keys such as `ABC-123` and first names on their own are fine.
- **Machine-specific values live on the machine.** Which services to watch, who reviews, local paths: read them from local settings. Never ship them as defaults in the code.
- **Output from real data stays local.** Logs, sample results and screenshots from a run on the developer's real setup don't go into a commit or PR as-is. Describe them, or swap every real value for a fictional one first.
- **Commit only source.** Never commit symlinks, `node_modules`, or anything that points into the local machine. Before every commit, read `git diff --cached` for absolute paths and real names.
- **Found one already in the repo?** Fix it in a commit whose message doesn't quote the value (for example "replace a real name with a fictional one"), and tell the developer so they can decide whether history and npm need cleaning too.

## Registry verification invariant

Post-publish verification and reruns share one 15-minute deadline for package integrity and dist-tags, using direct no-cache registry reads and backoff capped at 30 seconds. Never accept an integrity mismatch, a prerelease on latest, or a tag that is still wrong at the deadline. Keep the publish job timeout long enough for verification plus setup, and keep the standalone checker aligned with paseo-plugin-kit/release/check-dist-tag.mjs.
