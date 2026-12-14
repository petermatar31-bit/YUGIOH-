import test from "node:test";
import assert from "node:assert/strict";
import { createDuelState } from "./duel-core.js";
import { normalSummon, setMonster, specialSummon } from "./summon-core.js";

function setup(hand = [], field = []) {
  return createDuelState({
    players: [
      { id: "p1", hand, field },
      { id: "p2" }
    ],
    turnPlayerId: "p1",
    phase: "MAIN1"
  });
}

test("Level 4 monster can be Normal Summoned without tribute", () => {
  const state = setup([{ id: "m1", name: "Test Scout", card_type: "monster", level: 4, attack: 1200, defense: 900 }]);
  const event = normalSummon(state, { playerId: "p1", cardId: "m1" });
  assert.equal(event.summonType, "NORMAL_SUMMON");
  assert.equal(state.players[0].field[0].zone, "monster_1");
  assert.equal(state.players[0].field[0].face_up, true);
  assert.equal(state.players[0].hand.length, 0);
});

test("Level 5 monster requires one tribute", () => {
  const state = setup(
    [{ id: "m2", card_type: "monster", level: 5, attack: 1800, defense: 1200 }],
    [{ id: "tribute1", card_type: "monster", level: 4, zone: "monster_1" }]
  );
  assert.throws(() => normalSummon(state, { playerId: "p1", cardId: "m2" }), /requires 1 tribute/);
  const event = normalSummon(state, { playerId: "p1", cardId: "m2", tributeIds: ["tribute1"] });
  assert.equal(event.summonType, "TRIBUTE_SUMMON");
  assert.equal(state.players[0].graveyard[0].id, "tribute1");
  assert.equal(state.players[0].field[0].id, "m2");
});

test("Set monster is placed face-down in Defense Position", () => {
  const state = setup([{ id: "m3", card_type: "monster", level: 4 }]);
  const event = setMonster(state, { playerId: "p1", cardId: "m3" });
  assert.equal(event.summonType, "SET_MONSTER");
  assert.equal(state.players[0].field[0].position, "defense");
  assert.equal(state.players[0].field[0].face_up, false);
});

test("Normal Summon and Set share one per-turn allowance", () => {
  const state = setup([
    { id: "m1", card_type: "monster", level: 4 },
    { id: "m2", card_type: "monster", level: 4 }
  ]);
  normalSummon(state, { playerId: "p1", cardId: "m1" });
  assert.throws(() => setMonster(state, { playerId: "p1", cardId: "m2" }), /already been used/);
});

test("Special Summon requires trusted legality rule and moves card from source zone", () => {
  const state = setup([{ id: "sp1", card_type: "monster", level: 7 }]);
  assert.throws(() => specialSummon(state, { playerId: "p1", cardId: "sp1" }), /trusted Special Summon/);
  const event = specialSummon(state, {
    playerId: "p1",
    cardId: "sp1",
    canSpecialSummon: ({ card }) => card.level === 7
  });
  assert.equal(event.summonType, "SPECIAL_SUMMON");
  assert.equal(state.players[0].hand.length, 0);
  assert.equal(state.players[0].field[0].id, "sp1");
});

test("Summoning is rejected outside Main Phases", () => {
  const state = setup([{ id: "m1", card_type: "monster", level: 4 }]);
  state.phase = "BATTLE";
  assert.throws(() => normalSummon(state, { playerId: "p1", cardId: "m1" }), /not available in this phase/);
});

test("Tribute Summon can use a full field by tributing one monster", () => {
  const field = Array.from({ length: 5 }, (_, index) => ({
    id: `field${index + 1}`,
    card_type: "monster",
    level: 4,
    zone: `monster_${index + 1}`
  }));
  const state = setup(
    [{ id: "high", card_type: "monster", level: 7 }],
    field
  );
  const event = normalSummon(state, {
    playerId: "p1",
    cardId: "high",
    tributeIds: ["field1", "field2"]
  });
  assert.equal(event.summonType, "TRIBUTE_SUMMON");
  assert.equal(state.players[0].field.length, 4);
  assert.equal(state.players[0].field.some((card) => card.id === "high"), true);
  assert.equal(state.players[0].graveyard.length, 2);
});
