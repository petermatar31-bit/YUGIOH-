import test from "node:test";
import assert from "node:assert/strict";
import { createUnityCommandAdapter } from "./unity-command-adapter.js";

test("encodes a presentation command with a versioned envelope", () => {
  const adapter = createUnityCommandAdapter();
  const encoded = adapter.encodeCommand({
    monsterId: "dark-magician-placeholder",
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
