import test from "node:test";
import assert from "node:assert/strict";
import {
  createDuelState,
  createDefaultEffectRegistry,
  activateEffect,
  resolveChain,
  advanceTurn,
} from "./duel-core.js";

const setup = () => {
  const state = createDuelState({
    players: [
      { id: "p1", deck: [{ id: "d1" }, { id: "d2" }] },
      { id: "p2" },
    ],
    turnPlayerId: "p1",
  });
  return { state, registry: createDefaultEffectRegistry() };
};

test("draw handler moves cards from deck to hand", () => {
  const { state, registry } = setup();
  activateEffect(state, registry, {
    effect: { id: "draw-one", timing: ["MAIN1"], operation: { handler_id: "draw", parameters: { amount: 1 } } },
    controllerId: "p1",
  });
  resolveChain(state, registry);
  assert.equal(state.players[0].hand.length, 1);
  assert.equal(state.players[0].deck.length, 1);
});

test("once-per-turn activation is enforced", () => {
  const { state, registry } = setup();
  const effect = { id: "once", once_per: "turn", operation: { handler_id: "gain_life_points", parameters: { amount: 500 } } };
  activateEffect(state, registry, { effect, controllerId: "p1" });
  assert.throws(() => activateEffect(state, registry, { effect, controllerId: "p1" }), /already used/);
});

test("chain links resolve in reverse activation order", () => {
  const { state, registry } = setup();
  const effect = (id, amount) => ({ id, operation: { handler_id: "gain_life_points", parameters: { amount } } });
  activateEffect(state, registry, { effect: effect("first", 100), controllerId: "p1" });
  activateEffect(state, registry, { effect: effect("second", 200), controllerId: "p1" });
  const results = resolveChain(state, registry);
  assert.deepEqual(results.map((entry) => entry.effectId), ["second", "first"]);
  assert.equal(state.players[0].lifePoints, 8300);
});

test("turn advance resets once-per-turn usage", () => {
  const { state } = setup();
  state.usedEffectsThisTurn.push("p1:once");
  advanceTurn(state, "p2");
  assert.equal(state.usedEffectsThisTurn.length, 0);
  assert.equal(state.phase, "DRAW");
});
