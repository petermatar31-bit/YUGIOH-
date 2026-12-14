import test from "node:test";
import assert from "node:assert/strict";
import { createDuelState } from "./duel-core.js";
import { createAdvancedSummonRegistry, advancedSummon } from "./advanced-summon-core.js";

function setup({ hand = [], field = [], extraDeck = [] } = {}) {
  const state = createDuelState({
    players: [{ id: "p1", hand, field, extraDeck }, { id: "p2" }],
    turnPlayerId: "p1",
    phase: "MAIN1"
  });
  return state;
}

function registryFor(method, validator) {
  const registry = createAdvancedSummonRegistry();
  registry.register(method, validator);
  return registry;
}

test("Fusion procedure uses trusted validator and sends materials to Graveyard", () => {
  const state = setup({
    field: [{ id: "mat1", card_type: "monster", zone: "monster_1" }],
    hand: [{ id: "mat2", card_type: "monster" }],
    extraDeck: [{ id: "fusion1", card_type: "monster", summon_method: "FUSION" }]
  });
  const registry = registryFor("FUSION", ({ materials }) => ({
    legal: materials.length === 2,
    destinationZone: "monster_1",
    position: "attack",
    materialMoves: materials.map(({ card, fromZone }) => ({
      cardId: card.id, fromZone, destination: "graveyard"
    }))
  }));
  const event = advancedSummon(state, {
    playerId: "p1", cardId: "fusion1", method: "FUSION",
    materialIds: ["mat1", "mat2"], registry
  });
  assert.equal(event.summonType, "FUSION_SUMMON");
  assert.equal(state.players[0].graveyard.length, 2);
  assert.equal(state.players[0].field[0].id, "fusion1");
});

test("Xyz procedure attaches materials under the summoned monster", () => {
  const state = setup({
    field: [{ id: "lv4a", card_type: "monster", level: 4, zone: "monster_1" }],
    extraDeck: [{ id: "xyz1", card_type: "monster" }]
  });
  const registry = registryFor("XYZ", ({ materials, summonedCard }) => ({
    legal: materials.length === 1 && summonedCard.id === "xyz1",
    destinationZone: "monster_1",
    materialMoves: materials.map(({ card, fromZone }) => ({
      cardId: card.id, fromZone, destination: "overlay", attachToCardId: "xyz1"
    }))
  }));
  advancedSummon(state, {
    playerId: "p1", cardId: "xyz1", method: "XYZ",
    materialIds: ["lv4a"], registry
  });
  assert.equal(state.players[0].field[0].overlayMaterials[0].id, "lv4a");
  assert.equal(state.players[0].graveyard.length, 0);
});

test("Pendulum procedure can return a field material face-up to Extra Deck", () => {
  const state = setup({
    hand: [{ id: "pendulum1", card_type: "monster", pendulum: true }],
    field: [{ id: "fieldMat", card_type: "monster", zone: "monster_1" }]
  });
  const registry = registryFor("PENDULUM", ({ materials }) => ({
    legal: materials.length === 1,
    destinationZone: "monster_1",
    materialMoves: [{ cardId: "fieldMat", fromZone: "field", destination: "faceup_extra_deck" }]
  }));
  advancedSummon(state, {
    playerId: "p1", cardId: "pendulum1", method: "PENDULUM",
    fromZone: "hand", materialIds: ["fieldMat"], registry
  });
  assert.equal(state.players[0].extraDeck[0].id, "fieldMat");
  assert.equal(state.players[0].extraDeck[0].face_up, true);
});

test("Synchro, Link, and Ritual methods are supported as registered procedures", () => {
  for (const method of ["SYNCHRO", "LINK", "RITUAL"]) {
    const fromZone = method === "RITUAL" ? "hand" : "extraDeck";
    const state = setup({
      [fromZone]: [{ id: method.toLowerCase(), card_type: "monster" }]
    });
    const registry = registryFor(method, () => ({
      legal: true,
      destinationZone: "monster_1",
      materialMoves: []
    }));
    const event = advancedSummon(state, {
      playerId: "p1", cardId: method.toLowerCase(), method,
      fromZone, registry
    });
    assert.equal(event.summonType, `${method}_SUMMON`);
  }
});

test("Advanced summon refuses to guess a method without a rules validator", () => {
  const state = setup({ extraDeck: [{ id: "fusion1", card_type: "monster" }] });
  const registry = createAdvancedSummonRegistry();
  assert.throws(() => advancedSummon(state, {
    playerId: "p1", cardId: "fusion1", method: "FUSION", registry
  }), /No trusted rules procedure/);
});

test("Advanced summon rejects duplicate materials without changing state", () => {
  const state = setup({
    field: [{ id: "mat1", card_type: "monster", zone: "monster_1" }],
    extraDeck: [{ id: "fusion1", card_type: "monster" }]
  });
  const registry = registryFor("FUSION", () => ({ legal: true, destinationZone: "monster_2", materialMoves: [] }));
  assert.throws(() => advancedSummon(state, {
    playerId: "p1", cardId: "fusion1", method: "FUSION",
    materialIds: ["mat1", "mat1"], registry
  }), /unique list/);
  assert.equal(state.players[0].field.length, 1);
  assert.equal(state.players[0].extraDeck.length, 1);
});
