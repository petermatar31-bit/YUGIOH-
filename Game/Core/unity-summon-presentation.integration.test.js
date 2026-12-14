import test from "node:test";
import assert from "node:assert/strict";
import { createDuelState } from "./duel-core.js";
import { normalSummon, setMonster } from "./summon-core.js";
import { createUnityDuelPresentationRuntime } from "./unity-duel-presentation-runtime.js";

const profile = {
  monster_id: "dark-magician-placeholder",
  profile_status: "placeholder",
  asset_rights: "original",
  animation_set: { summon: "Summon" }
};

function runtimeFor(sent) {
  return createUnityDuelPresentationRuntime({
    getUnityInstance: () => ({
      SendMessage: (objectName, methodName, json) => {
        sent.push({ objectName, methodName, command: JSON.parse(json) });
      }
    }),
    cardCatalog: { "dm-instance-01": "dark-magician-placeholder" },
    profiles: [profile]
  });
}

function duelWithDarkMagician() {
  return createDuelState({
    players: [
      { id: "p1", hand: [{
        id: "dm-instance-01",
        name: "Dark Magician (prototype data)",
        card_type: "monster",
        level: 7,
        attack: 2500,
        defense: 2100
      }], field: [\n        { id: "tribute-a", card_type: "monster", level: 4, zone: "monster_1" },\n        { id: "tribute-b", card_type: "monster", level: 4, zone: "monster_2" }\n      ] },
      { id: "p2" }
    ],
    turnPlayerId: "p1",
    phase: "MAIN1"
  });
}

test("real Normal Summon result produces one presentation summon command", async () => {
  const state = duelWithDarkMagician();
  const event = normalSummon(state, {
    playerId: "p1",
    cardId: "dm-instance-01",
    tributeIds: ["tribute-a", "tribute-b"]
  });
  const sent = [];
  const runtime = runtimeFor(sent);

  await runtime.handleEvent(event);

  assert.equal(event.type, "MONSTER_SUMMONED");
  assert.equal(event.summonType, "TRIBUTE_SUMMON");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].command.action, "summon");
  assert.equal(sent[0].command.monsterId, "dark-magician-placeholder");
  assert.equal(sent[0].command.payload.zone, "monster_1");
  assert.equal(sent[0].command.payload.playerId, "p1");
});

test("face-down Set event does not reveal or summon a 3D monster actor", async () => {
  const state = createDuelState({
    players: [
      { id: "p1", hand: [{
        id: "dm-instance-01",
        card_type: "monster",
        level: 4
      }] },
      { id: "p2" }
    ],
    turnPlayerId: "p1",
    phase: "MAIN1"
  });
  const event = setMonster(state, { playerId: "p1", cardId: "dm-instance-01" });
  const sent = [];
  const runtime = runtimeFor(sent);

  await runtime.handleEvent(event);

  assert.equal(event.summonType, "SET_MONSTER");
  assert.equal(sent.length, 0);
});
