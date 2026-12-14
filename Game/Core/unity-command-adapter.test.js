import test from "node:test";
import assert from "node:assert/strict";
import { createUnityCommandAdapter } from "./unity-command-adapter.js";

test("encodes a presentation command with a versioned envelope", () => {
  const adapter = createUnityCommandAdapter();
  const encoded = adapter.encodeCommand({
    monsterId: "dark-magician-placeholder",
    actorId: "player-a-card-17",
    action: "summon",
    animation: "summon_intro",
    payload: { zone: "A-M1", playerId: "player-a" }
  });

  assert.deepEqual(encoded, {
    protocol: "yugioh-unity",
    protocolVersion: 1,
    sequence: 1,
    kind: "monster_command",
    monsterId: "dark-magician-placeholder",
    actorId: "player-a-card-17",
    action: "summon",
    animation: "summon_intro",
    vfxProfile: null,
    audioProfile: null,
    payload: { zone: "A-M1", playerId: "player-a" }
  });
});

test("assigns increasing sequence numbers across batches", () => {
  const adapter = createUnityCommandAdapter({ startSequence: 7 });
  const result = adapter.encodeBatch([
    { monsterId: "m1", action: "idle" },
    { monsterId: "m2", action: "attack" }
  ]);
  assert.deepEqual(result.map((entry) => entry.sequence), [7, 8]);
});

test("serializes one JSON envelope per line", () => {
  const adapter = createUnityCommandAdapter();
  const serialized = adapter.serializeBatch([
    { monsterId: "m1", action: "walk" },
    { monsterId: "m1", action: "turn" }
  ]);
  const lines = serialized.split("\n");
  assert.equal(lines.length, 2);
  assert.equal(JSON.parse(lines[0]).sequence, 1);
  assert.equal(JSON.parse(lines[1]).sequence, 2);
});

test("rejects invalid commands and sequence settings", () => {
  assert.throws(() => createUnityCommandAdapter({ startSequence: 0 }));
  const adapter = createUnityCommandAdapter();
  assert.throws(() => adapter.encodeCommand({ action: "summon" }), /monsterId/);
  assert.throws(() => adapter.encodeCommand({ monsterId: "m1", action: "teleport" }), /Unsupported/);
});

test("defaults actorId to monster profile ID for older callers", () => {
  const adapter = createUnityCommandAdapter();
  const encoded = adapter.encodeCommand({ monsterId: "test-monster", action: "idle" });
  assert.equal(encoded.actorId, "test-monster");
});

test("rejects a blank actor instance ID", () => {
  const adapter = createUnityCommandAdapter();
  assert.throws(() => adapter.encodeCommand({
    monsterId: "test-monster",
    actorId: " ",
    action: "idle"
  }), /actorId/);
});

test("encodes explicit actor despawn commands", () => {
  const adapter = createUnityCommandAdapter();
  const encoded = adapter.encodeCommand({
    monsterId: "shared-profile",
    actorId: "card-instance-9",
    action: "despawn",
    payload: { reason: "left_field" }
  });
  assert.equal(encoded.action, "despawn");
  assert.equal(encoded.actorId, "card-instance-9");
});
