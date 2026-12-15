import test from "node:test";
import assert from "node:assert/strict";
import { createDuelState, createEffectRegistry, activateEffect, resolveChain } from "./duel-core.js";
import { registerEternalSoulEffects } from "./eternal-soul-effects.js";

const effect = {
  id: "eternal_soul_special_summon",
  once_per: "turn",
  operation: {
    handler_id: "eternal_soul_special_summon_dark_magician"
  }
};

function makeState({ hand = [], graveyard = [], field = [] } = {}) {
  return createDuelState({
    players: [
      { id: "p1", hand, graveyard, field: [
        { id: "eternal", name: "Eternal Soul", type: "trap", face_up: true },
        ...field
      ] },
      { id: "p2" }
    ],
    turnPlayerId: "p1",
    phase: "MAIN1"
  });
}

function setup() {
  const registry = createEffectRegistry();
  registerEternalSoulEffects(registry);
  return registry;
}

test("Eternal Soul Special Summons Dark Magician from the hand", () => {
  const state = makeState({ hand: [{ id: "dm-hand", name: "Dark Magician", type: "monster", atk: 2500 }] });
  const registry = setup();
  activateEffect(state, registry, {
    effect, controllerId: "p1", sourceCardId: "eternal",
    parameters: undefined
  });
  // Supply the target through the effect definition's parameters.
  state.chain[0].parameters = { targetCardId: "dm-hand" };
  const [resolved] = resolveChain(state, registry);
  assert.deepEqual(resolved.result, { cardId: "dm-hand", zone: "monster_1", fromZone: "hand" });
  assert.equal(state.players[0].hand.length, 0);
  assert.equal(state.players[0].field.find(card => card.id === "dm-hand").face_up, true);
  assert.equal(state.eventLog.at(-2).type, "MONSTER_SUMMONED");
});

test("Eternal Soul Special Summons Dark Magician from the Graveyard", () => {
  const state = makeState({ graveyard: [{ id: "dm-gy", name: "Dark Magician", card_type: "monster" }] });
  const registry = setup();
  const targetedEffect = { ...effect, operation: { ...effect.operation, parameters: { targetCardId: "dm-gy" } } };
  activateEffect(state, registry, { effect: targetedEffect, controllerId: "p1", sourceCardId: "eternal" });
  const [resolved] = resolveChain(state, registry);
  assert.equal(resolved.result.fromZone, "graveyard");
  assert.equal(state.players[0].graveyard.length, 0);
});

test("Eternal Soul rejects a non-Dark-Magician target", () => {
  const state = makeState({ hand: [{ id: "blue", name: "Blue-Eyes White Dragon", type: "monster" }] });
  const registry = setup();
  const targetedEffect = { ...effect, operation: { ...effect.operation, parameters: { targetCardId: "blue" } } };
  activateEffect(state, registry, { effect: targetedEffect, controllerId: "p1", sourceCardId: "eternal" });
  assert.throws(() => resolveChain(state, registry), /must be Dark Magician/);
  assert.equal(state.players[0].hand.length, 1);
});

test("Eternal Soul rechecks its face-up source at resolution", () => {
  const state = makeState({ hand: [{ id: "dm", name: "Dark Magician", type: "monster" }] });
  const registry = setup();
  const targetedEffect = { ...effect, operation: { ...effect.operation, parameters: { targetCardId: "dm" } } };
  activateEffect(state, registry, { effect: targetedEffect, controllerId: "p1", sourceCardId: "eternal" });
  state.players[0].field.find(card => card.id === "eternal").face_up = false;
  assert.throws(() => resolveChain(state, registry), /remain face-up/);
  assert.equal(state.players[0].hand.length, 1);
});

test("Eternal Soul rejects activation when no Main Monster Zone is available at resolution", () => {
  const occupied = [1,2,3,4,5].map(n => ({ id: "m" + n, name: "Monster " + n, type: "monster", zone: "monster_" + n }));
  const state = makeState({ hand: [{ id: "dm", name: "Dark Magician", type: "monster" }], field: occupied });
  const registry = setup();
  const targetedEffect = { ...effect, operation: { ...effect.operation, parameters: { targetCardId: "dm" } } };
  activateEffect(state, registry, { effect: targetedEffect, controllerId: "p1", sourceCardId: "eternal" });
  assert.throws(() => resolveChain(state, registry), /available Main Monster Zone/);
  assert.equal(state.players[0].hand.length, 1);
});
