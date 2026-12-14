import test from "node:test";
import assert from "node:assert/strict";
import { createDuelState, createDefaultEffectRegistry } from "./duel-core.js";
import { createChainWindow, canRespondToChain, addChainResponse, passChainPriority, resolveChainWindow } from "./chain-window-core.js";

const setup = () => ({
  state: createDuelState({ players: [{ id: "p1" }, { id: "p2" }], turnPlayerId: "p1" }),
  registry: createDefaultEffectRegistry(),
});
const link = (effectId, controllerId, spellSpeed, amount) => ({
  effectId, controllerId, spellSpeed, handlerId: "gain_life_points",
  parameters: { amount },
});

test("response priority alternates and two passes unlock LIFO resolution", () => {
  const { state, registry } = setup();
  createChainWindow(state, link("one", "p1", 1, 100));
  assert.equal(state.chainWindow.priorityPlayerId, "p2");
  assert.equal(canRespondToChain(state, link("illegal-speed-one", "p2", 1, 50)), false);
  addChainResponse(state, link("two", "p2", 2, 200));
  assert.equal(state.chainWindow.priorityPlayerId, "p1");
  addChainResponse(state, link("three", "p1", 2, 300));
  passChainPriority(state, "p2");
  assert.equal(state.chainWindow.priorityPlayerId, "p1");
  assert.throws(() => resolveChainWindow(state, registry), /Both players must pass/);
  passChainPriority(state, "p1");
  const results = resolveChainWindow(state, registry);
  assert.deepEqual(results.map((entry) => entry.effectId), ["three", "two", "one"]);
  assert.equal(state.players[0].lifePoints, 8400);
  assert.equal(state.players[1].lifePoints, 8200);
  assert.equal(state.chainWindow.status, "resolved");
});

test("only the player with priority may respond or pass", () => {
  const { state } = setup();
  createChainWindow(state, link("one", "p1", 1, 100));
  assert.throws(() => addChainResponse(state, link("wrong-player", "p1", 2, 100)), /cannot respond/);
  assert.throws(() => passChainPriority(state, "p1"), /holding response priority/);
});

test("Counter-Speed link can respond to a Speed 2 link", () => {
  const { state } = setup();
  createChainWindow(state, link("quick", "p1", 2, 100));
  assert.equal(canRespondToChain(state, link("counter", "p2", 3, 100)), true);
});
