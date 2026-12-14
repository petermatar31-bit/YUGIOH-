import test from "node:test";
import assert from "node:assert/strict";
import { createUnityDuelPresentationRuntime } from "./unity-duel-presentation-runtime.js";

const profile = {
  monster_id: "dark-magician-placeholder",
  animation_set: { summon: "Summon" }
};

test("connects a confirmed summon event to the Unity WebGL receiver", async () => {
  const sent = [];
  const unity = { SendMessage: (...args) => sent.push(args) };
  const runtime = createUnityDuelPresentationRuntime({
    getUnityInstance: () => unity,
    cardCatalog: { "dark-magician-card": "dark-magician-placeholder" },
    profiles: [profile]
  });

  const result = await runtime.handleEvent({
    type: "MONSTER_SUMMONED",
    cardId: "dark-magician-card",
    summonType: "NORMAL",
    zone: "MONSTER_1",
    playerId: "player-1"
  });

  assert.equal(result.commands.length, 1);
  assert.equal(result.commands[0].action, "summon");
  assert.equal(sent.length, 1);
  assert.equal(sent[0][0], "Presentation Command Receiver");
  assert.equal(sent[0][1], "ReceiveJsonFromWebGL");
  const envelope = JSON.parse(sent[0][2]);
  assert.equal(envelope.monsterId, "dark-magician-placeholder");
  assert.equal(envelope.sequence, 1);
  assert.equal(envelope.payload.zone, "MONSTER_1");
});

test("does not call Unity for events without a mapped presentation command", async () => {
  let calls = 0;
  const runtime = createUnityDuelPresentationRuntime({
    getUnityInstance: () => ({ SendMessage: () => calls++ }),
    cardCatalog: { "dark-magician-card": "dark-magician-placeholder" },
    profiles: [profile]
  });
  const result = await runtime.handleEvent({ type: "UNKNOWN_EVENT" });
  assert.equal(result.commands.length, 0);
  assert.equal(calls, 0);
});

test("fails clearly when Unity WebGL is not ready", async () => {
  const runtime = createUnityDuelPresentationRuntime({
    getUnityInstance: () => null,
    cardCatalog: { "dark-magician-card": "dark-magician-placeholder" },
    profiles: [profile]
  });
  await assert.rejects(
    runtime.handleEvent({ type: "MONSTER_SUMMONED", cardId: "dark-magician-card" }),
    /Unity WebGL is not ready/
  );
});
