import test from "node:test";
import assert from "node:assert/strict";
import { createDuelState } from "./duel-core.js";
import { declareAttack, resolveBattle, resetBattleFlags } from "./battle-core.js";

function setup({ attackerAtk = 2000, targetAtk = 1500, targetDef = 1000, targetPosition = "attack" } = {}) {
  const state = createDuelState({
    players: [
      { id: "p1", field: [{ id: "a", card_type: "monster", attack: attackerAtk, defense: 1000, position: "attack" }] },
      { id: "p2", field: [{ id: "b", card_type: "monster", attack: targetAtk, defense: targetDef, position: targetPosition }] },
    ],
    turnPlayerId: "p1",
    phase: "BATTLE",
  });
  return state;
}

test("stronger attacker destroys attack-position monster and inflicts difference", () => {
  const state = setup();
  const attack = declareAttack(state, { attackerControllerId: "p1", attackerCardId: "a", targetCardId: "b" });
  const result = resolveBattle(state, attack);
  assert.equal(result.type, "ATTACK_POSITION_DESTROYED");
  assert.equal(state.players[1].lifePoints, 7500);
  assert.equal(state.players[1].graveyard[0].id, "b");
});

test("attack against stronger defense monster causes difference to attacker", () => {
  const state = setup({ attackerAtk: 1500, targetDef: 2000, targetPosition: "defense" });
  const attack = declareAttack(state, { attackerControllerId: "p1", attackerCardId: "a", targetCardId: "b" });
  const result = resolveBattle(state, attack);
  assert.equal(result.type, "DEFENSE_POSITION_SURVIVED");
  assert.equal(state.players[0].lifePoints, 7500);
});

test("direct attack is permitted only when opponent has no monsters", () => {
  const state = setup();
  state.players[1].field = [];
  const attack = declareAttack(state, { attackerControllerId: "p1", attackerCardId: "a" });
  const result = resolveBattle(state, attack);
  assert.equal(result.damage, 2000);
  assert.equal(state.players[1].lifePoints, 6000);
});

test("a monster cannot attack twice until its attack flag is reset", () => {
  const state = setup();
  const attack = declareAttack(state, { attackerControllerId: "p1", attackerCardId: "a", targetCardId: "b" });
  resolveBattle(state, attack);
  assert.throws(() => declareAttack(state, { attackerControllerId: "p1", attackerCardId: "a", targetCardId: "b" }), /already attacked/);
  resetBattleFlags(state);
  assert.equal(state.players[0].field[0].hasAttackedThisTurn, false);
});
