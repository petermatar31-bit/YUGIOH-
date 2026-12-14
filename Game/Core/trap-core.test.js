import test from "node:test";
import assert from "node:assert/strict";
import { activateTrapAgainstAttack } from "./trap-core.js";
import { resolveBattle } from "./battle-core.js";

function setup() {
  const trap = { id: "trap-1", name: "Counter Signal", card_type: "trap", type: "trap", position: "set", face_up: false };
  const state = {
    phase: "BATTLE",
    turnPlayerId: "p1",
    chain: [],
    eventLog: [{ type: "ATTACK_DECLARED", attackerControllerId: "p1", attackerCardId: "m1" }],
    players: [
      { id: "p1", field: [{ id: "m1", card_type: "monster" }], graveyard: [] },
      { id: "p2", field: [trap], graveyard: [] }
    ]
  };
  return { state, trap, attack: { attackerControllerId: "p1", attackerCardId: "m1", targetCardId: null } };
}

test("a defending player can use a Set Trap to cancel a declared attack", () => {
  const { state, attack } = setup();
  const result = activateTrapAgainstAttack(state, { defenderId: "p2", trapCardId: "trap-1", attack });
  assert.equal(result.cancelled, true);
  assert.equal(attack.cancelled, true);
  assert.equal(state.players[1].field.length, 0);
  assert.equal(state.players[1].graveyard[0].id, "trap-1");
});

test("Trap response rejects a face-up or non-Trap card", () => {
  const { state, attack } = setup();
  state.players[1].field[0].face_up = true;
  assert.throws(() => activateTrapAgainstAttack(state, { defenderId: "p2", trapCardId: "trap-1", attack }), /face-down Set Trap/);
});

test("Trap response rejects the turn player and non-Battle phases", () => {
  const { state, attack } = setup();
  assert.throws(() => activateTrapAgainstAttack(state, { defenderId: "p1", trapCardId: "trap-1", attack }), /non-turn player/);
  state.phase = "MAIN1";
  assert.throws(() => activateTrapAgainstAttack(state, { defenderId: "p2", trapCardId: "trap-1", attack }), /Battle Phase/);
});

test("Trap response rejects an attack that has already resolved", () => {
  const { state, attack } = setup();
  state.eventLog.push({ type: "BATTLE_RESOLVED", attackerCardId: "m1" });
  assert.throws(() => activateTrapAgainstAttack(state, { defenderId: "p2", trapCardId: "trap-1", attack }), /already resolved/);
});

test("Trap response rejects a missing declared attack", () => {
  const { state, attack } = setup();
  state.eventLog = [];
  assert.throws(() => activateTrapAgainstAttack(state, { defenderId: "p2", trapCardId: "trap-1", attack }), /No matching declared attack/);
});

test("a cancelled attack cannot proceed to battle resolution", () => {
  const { state, attack } = setup();
  activateTrapAgainstAttack(state, { defenderId: "p2", trapCardId: "trap-1", attack });
  assert.throws(() => resolveBattle(state, attack), /attack was cancelled/);
});
