import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyWorkspaceUpdate,
  FOLLOW_PRESENCE,
  followLabel,
  followUpLoaded,
  parseFollowState,
  toWorkspaceInfo,
  workspaceMap,
  type WorkspaceDescriptor,
} from "../client/model.ts";

// Invariant: without Follow-up the switcher looks and behaves exactly as before. Follow-up's word comes
// only from its documented `follow-up.state` workspace metadata entry, and is drawn only while Follow-up's
// client marker is present. Nothing here waits on, asks or polls Follow-up.

const descriptor = (over: Partial<WorkspaceDescriptor> = {}): WorkspaceDescriptor => ({
  id: "w1",
  name: "Checkout redesign",
  projectDisplayName: "app",
  status: "done",
  ...over,
});
const entry = (value: unknown) => ({ "follow-up.state": value });
const loaded = { [FOLLOW_PRESENCE]: { v: 1 } };

test("a version 1 entry maps to its label and tone", () => {
  assert.deepEqual(parseFollowState(entry({ v: 1, label: "Merge ready", tone: "success" })), { label: "Merge ready", tone: "success" });
  assert.deepEqual(toWorkspaceInfo(descriptor({ metadata: entry({ v: 1, label: "Needs you", tone: "attention" }) }))?.follow, {
    label: "Needs you",
    tone: "attention",
  });
});

test("Follow-up absent or an older Paseo: no metadata, no key, no word", () => {
  assert.equal(toWorkspaceInfo(descriptor())?.follow, null);
  assert.equal(toWorkspaceInfo(descriptor({ metadata: null }))?.follow, null);
  assert.equal(toWorkspaceInfo(descriptor({ metadata: { "another-plugin.key": { v: 1 } } }))?.follow, null);
});

test("anything that isn't exactly version 1 is not Follow-up's word", () => {
  for (const value of [
    null,
    "Needs you",
    [],
    { label: "Needs you", tone: "attention" },
    { v: 2, label: "Needs you", tone: "attention" },
    { v: 1, label: "", tone: "attention" },
    { v: 1, label: "   ", tone: "attention" },
    { v: 1, label: "x".repeat(41), tone: "attention" },
    { v: 1, label: 7, tone: "attention" },
    { v: 1, label: "Needs you", tone: "rainbow" },
    { v: 1, label: "Needs you" },
  ]) assert.equal(parseFollowState(entry(value)), null, JSON.stringify(value));
});

test("the rest of the row is the same with or without an entry", () => {
  const base = descriptor({ status: "running", diffStat: { additions: 2, deletions: 1 } });
  const { follow: _a, ...without } = toWorkspaceInfo(base)!;
  const { follow: _b, ...withEntry } = toWorkspaceInfo({ ...base, metadata: entry({ v: 1, label: "Needs you", tone: "attention" }) })!;
  assert.deepEqual(withEntry, without);
});

test("the marker gates the word: leftover metadata after an uninstall never shows", () => {
  const info = toWorkspaceInfo(descriptor({ metadata: entry({ v: 1, label: "Merge ready", tone: "success" }) }));
  assert.equal(followUpLoaded({}), false);
  assert.equal(followLabel(info, followUpLoaded({})), null);
  assert.deepEqual(followLabel(info, followUpLoaded(loaded)), { label: "Merge ready", tone: "success" });
});

test("disabling Follow-up mid-session takes the word away on the next read, no reload", () => {
  const scope: Record<symbol, unknown> = { [FOLLOW_PRESENCE]: { v: 1 } };
  const info = toWorkspaceInfo(descriptor({ metadata: entry({ v: 1, label: "Needs you", tone: "attention" }) }));
  assert.ok(followLabel(info, followUpLoaded(scope)));
  delete scope[FOLLOW_PRESENCE];
  assert.equal(followLabel(info, followUpLoaded(scope)), null);
});

test("an unknown or broken marker reads as not loaded", () => {
  assert.equal(followUpLoaded({ [FOLLOW_PRESENCE]: true }), false);
  assert.equal(followUpLoaded({ [FOLLOW_PRESENCE]: { v: 2 } }), false);
  const throwing = Object.defineProperty({}, FOLLOW_PRESENCE, { get() { throw new Error("gone"); } });
  assert.equal(followUpLoaded(throwing), false);
});

test("a pushed update replaces or clears the word; the order never changes", () => {
  const map = workspaceMap([
    descriptor({ id: "a" }),
    descriptor({ id: "b", metadata: entry({ v: 1, label: "Needs you", tone: "attention" }) }),
  ]);
  const order = [...map.keys()];
  const changed = applyWorkspaceUpdate(map, { kind: "upsert", workspace: descriptor({ id: "b", metadata: entry({ v: 1, label: "Merge ready", tone: "success" }) }) });
  assert.deepEqual(changed.get("b")?.follow, { label: "Merge ready", tone: "success" });
  const cleared = applyWorkspaceUpdate(changed, { kind: "upsert", workspace: descriptor({ id: "b", metadata: { "follow-up.state": null } }) });
  assert.equal(cleared.get("b")?.follow, null);
  assert.deepEqual([...cleared.keys()], order);
});

test("an error word is dropped when the row's own status already says Failed, kept when Paseo shows no failure", () => {
  const error = entry({ v: 1, label: "Error", tone: "danger" });
  assert.equal(followLabel(toWorkspaceInfo(descriptor({ status: "failed", metadata: error })), true), null);
  assert.deepEqual(followLabel(toWorkspaceInfo(descriptor({ status: "done", metadata: error })), true), { label: "Error", tone: "danger" });
  // Only the repeat goes: another word on a failed row still shows.
  assert.deepEqual(followLabel(toWorkspaceInfo(descriptor({ status: "failed", metadata: entry({ v: 1, label: "Merge", tone: "success" }) })), true), { label: "Merge", tone: "success" });
});
