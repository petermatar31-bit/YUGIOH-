import test from "node:test";
import assert from "node:assert/strict";
import { createDuelState, createEffectRegistry, activateEffect, resolveChain } from "./duel-core.js";
import { countSoulServantNames, registerDarkMagicianEffects } from "./dark-magician-effects.js";

function makeState(overrides = {}) {
  return createDuelState({
    players: [
      {
        id: "p1",
        deck: [{ id: "d1" }, { id: "d2" }, { id: "d3" }, { id: "d4" }],
        graveyard: [{ id: "ss", name: "Soul Servant", type: "spell" }],
        field: [
          { id: "dm", name: "Dark Magician", type: "monster" },
          { id: "hidden", name: "Dark Magician Girl", type: "monster", faceDown: true },
        ],
        ...overrides.p1,
      },
      {
        id: "p2",
        graveyard: [
          { id: "girl", name: "Dark Magician Girl", type: "monster" },
          { id: "mahad", name: "Palladium Oracle Mahad", type: "monster" },
          { id: "other", name: "Blue-Eyes White Dragon", type: "monster" },
        ],
        field: [{ id: "mana", name: "Palladium Oracle Mana", type: "monster" }],
        ...overrides.p2,
      },
    ],
    turnPlayerId: "p1",
    phase: "MAIN1",
  });
}

function makeRegistry() {
  const registry = createEffectRegistry();
  registerDarkMagicianEffects(registry);
  return registry;
}

const effect = {
  id: "soul_servant_gy",
  category: "ignition",
  timing: ["MAIN1", "MAIN2"],
  once_per: "turn",
  operation: { handler_id: "soul_servant_gy_draw" },
};

test("Soul Servant counts distinct qualifying names across both fields and Graveyards", () => {
  const state = makeState();
  assert.deepEqual([...countSoulServantNames(state)].sort(), [
    "Dark Magician",
    "Dark Magician Girl",
    "Palladium Oracle Mahad",
    "Palladium Oracle Mana",
  ]);
});

test("Soul Servant banishes itself and draws one card per distinct qualifying name", () => {
  const state = makeState();
  const registry = makeRegistry();

  activateEffect(state, registry, {
    effect,
    controllerId: "p1",
    sourceCardId: "ss",
  });
  const [resolution] = resolveChain(state, registry);

  assert.equal(resolution.result.drawCount, 4);
  assert.deepEqual(resolution.result.drawnCardIds, ["d1", "d2", "d3", "d4"]);
  assert.equal(state.players[0].graveyard.some((card) => card.id === "ss"), false);
  assert.equal(state.players[0].banished[0].id, "ss");
  assert.deepEqual(state.players[0].hand.map((card) => card.id), ["d1", "d2", "d3", "d4"]);
});

test("Soul Servant does not resolve if its source left the Graveyard", () => {
  const state = makeState();
  const registry = makeRegistry();
  activateEffect(state, registry, { effect, controllerId: "p1", sourceCardId: "ss" });
  state.players[0].graveyard = [];
  assert.throws(() => resolveChain(state, registry), /must still be in its controller's Graveyard/);
});

test("Soul Servant does not count face-down field monsters or non-monsters", () => {
  const state = makeState({
    p1: {
      field: [
        { id: "hidden", name: "Dark Magician Girl", type: "monster", faceDown: true },
        { id: "spell", name: "Dark Magician", type: "spell" },
      ],
    },
    p2: { field: [], graveyard: [] },
  });
  assert.equal(countSoulServantNames(state).size, 0);
});

test("Soul Servant does not resolve when the controller lacks enough Deck cards", () => {
  const state = makeState({ p1: { deck: [{ id: "only-one" }] } });
  const registry = makeRegistry();
  activateEffect(state, registry, { effect, controllerId: "p1", sourceCardId: "ss" });
  assert.throws(() => resolveChain(state, registry), /not enough cards remain/);
});
