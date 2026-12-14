import test from "node:test";
import assert from "node:assert/strict";
import { createDuelState } from "./duel-core.js";
import { activateFieldSpell, moveFieldCard, recoverTopCard, setSpellTrap, specialSummonExtraDeckPrototype } from "./zone-core.js";
function setup({ hand = [], field = [], extraDeck = [], graveyard = [], banished = [] } = {}) {
  return createDuelState({ players: [{ id: "p1", hand, field, extraDeck, graveyard, banished }, { id: "p2" }], turnPlayerId: "p1", phase: "MAIN1" });
}
test("Trap Set occupies a real Spell & Trap Zone and leaves the hand", () => {
  const state = setup({ hand: [{ id: "t1", card_type: "trap" }] });
  const result = setSpellTrap(state, { playerId: "p1", cardId: "t1" });
  assert.equal(result.zone, "spell_trap_1");
  assert.equal(state.players[0].field[0].face_up, false);
  assert.equal(state.players[0].hand.length, 0);
});
test("Field Spell occupies its dedicated zone and replaces the previous Field Spell to Graveyard", () => {
  const state = setup({ hand: [{ id: "f2", card_type: "spell", spell_kind: "field" }], field: [{ id: "f1", card_type: "spell", zone: "field_spell" }] });
  activateFieldSpell(state, { playerId: "p1", cardId: "f2" });
  assert.equal(state.players[0].field.find((c) => c.zone === "field_spell").id, "f2");
  assert.equal(state.players[0].graveyard[0].id, "f1");
});
test("A field card moves to exactly one destination zone", () => {
  const state = setup({ field: [{ id: "m1", card_type: "monster", zone: "monster_1" }] });
  moveFieldCard(state, { playerId: "p1", cardId: "m1", destination: "banished" });
  assert.equal(state.players[0].field.length, 0);
  assert.equal(state.players[0].banished[0].id, "m1");
});
test("Graveyard and Banished top cards can be recovered to hand", () => {
  const state = setup({ graveyard: [{ id: "g1" }], banished: [{ id: "b1" }] });
  recoverTopCard(state, { playerId: "p1", fromZone: "graveyard" });
  recoverTopCard(state, { playerId: "p1", fromZone: "banished" });
  assert.deepEqual(state.players[0].hand.map((c) => c.id), ["g1", "b1"]);
});
test("Extra Deck test summon moves a card into a shared Extra Monster Zone", () => {
  const state = setup({ extraDeck: [{ id: "x1", card_type: "monster", level: 6 }] });
  const result = specialSummonExtraDeckPrototype(state, { playerId: "p1", cardId: "x1", canSpecialSummon: () => true });
  assert.equal(result.zone, "extra_monster_1");
  assert.equal(state.players[0].extraDeck.length, 0);
  assert.equal(state.players[0].field[0].id, "x1");
});
test("Zone actions reject non-turn-player and non-Main-Phase actions", () => {
  const state = setup({ hand: [{ id: "t1", card_type: "trap" }] });
  state.phase = "BATTLE";
  assert.throws(() => setSpellTrap(state, { playerId: "p1", cardId: "t1" }), /Main Phase/);
});

test("Extra Monster Zones are shared between both players", () => {
  const state = setup({ extraDeck: [{ id: "x2", card_type: "monster", level: 6 }] });
  state.players[1].field.push({ id: "opponent-extra", card_type: "monster", zone: "extra_monster_1" });
  const result = specialSummonExtraDeckPrototype(state, { playerId: "p1", cardId: "x2", canSpecialSummon: () => true });
  assert.equal(result.zone, "extra_monster_2");
});
test("Extra Deck prototype summon is rejected when both shared Extra Monster Zones are occupied", () => {
  const state = setup({ extraDeck: [{ id: "x3", card_type: "monster", level: 6 }] });
  state.players[1].field.push(
    { id: "opponent-extra-1", card_type: "monster", zone: "extra_monster_1" },
    { id: "opponent-extra-2", card_type: "monster", zone: "extra_monster_2" }
  );
  assert.throws(() => specialSummonExtraDeckPrototype(state, { playerId: "p1", cardId: "x3", canSpecialSummon: () => true }), /Both shared Extra Monster Zones/);
});
