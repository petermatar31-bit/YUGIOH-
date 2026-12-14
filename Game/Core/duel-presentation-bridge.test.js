import test from "node:test";
import assert from "node:assert/strict";
import { createMonsterPresentationRegistry } from "./monster-presentation.js";
import { createDuelPresentationBridge } from "./duel-presentation-bridge.js";

function setup() {
  const registry = createMonsterPresentationRegistry();
  registry.register({
    monster_id: "test-dragon",
    profile_status: "placeholder",
    asset_rights: "original",
    animation_set: {
      summon: "summon_intro",
      attack: ["attack_bite"],
      destruction: "fall_apart"
    },
    vfx_profile: "blue_energy",
    audio_profile: "dragon_roar"
  });
  return createDuelPresentationBridge({
    registry,
    cardCatalog: { card_1: "test-dragon" }
  });
}

test("summon event creates a summon presentation command", () => {
  const bridge = setup();
  const commands = bridge.handleEvent({
    type: "MONSTER_SUMMONED",
    cardId: "card_1",
    playerId: "p1",
    summonType: "NORMAL_SUMMON",
    zone: "monster_1"
  });
  assert.equal(commands.length, 1);
  assert.equal(commands[0].action, "summon");
  assert.equal(commands[0].animation, "summon_intro");
});

test("attack event creates an attack presentation command", () => {
  const bridge = setup();
  const commands = bridge.handleEvent({
    type: "ATTACK_DECLARED",
    attackerCardId: "card_1",
    targetCardId: "opponent_card",
    attackerControllerId: "p1"
  });
  assert.equal(commands[0].action, "attack");
  assert.equal(commands[0].animation, "attack_bite");
});

test("unknown cards do not create visual commands", () => {
  const bridge = setup();
  assert.deepEqual(bridge.handleEvent({
    type: "MONSTER_SUMMONED",
    cardId: "not_mapped"
  }), []);
});

test("battle destruction event creates a destruction command", () => {
  const bridge = setup();
  const commands = bridge.handleEvent({
    eventType: "BATTLE_RESOLVED",
    type: "ATTACK_POSITION_DESTROYED",
    destroyedCardId: "card_1"
  });
  assert.equal(commands[0].action, "destruction");
  assert.equal(commands[0].animation, "fall_apart");
});
