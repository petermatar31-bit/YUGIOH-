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
      destruction: "fall_apart",
      damage_reaction: "take_hit"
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

test("resolved battle sends destruction and survivor reaction from authoritative result", async () => {
  const { createDuelState } = await import("./duel-core.js");
  const { declareAttack, resolveBattle } = await import("./battle-core.js");
  const registry = createMonsterPresentationRegistry();
  registry.register({
    monster_id: "test-warrior",
    profile_status: "placeholder",
    asset_rights: "original",
    animation_set: {
      attack: ["swing"],
      destruction: "fall_apart",
      damage_reaction: "take_hit"
    }
  });
  const bridge = createDuelPresentationBridge({
    registry,
    cardCatalog: { attacker: "test-warrior", defender: "test-warrior" }
  });
  const state = createDuelState({
    players: [
      { id: "p1", field: [{ id: "attacker", card_type: "monster", attack: 1000, defense: 1000 }] },
      { id: "p2", field: [{ id: "defender", card_type: "monster", attack: 2000, defense: 1000 }] }
    ],
    turnPlayerId: "p1",
    phase: "BATTLE"
  });
  const attack = declareAttack(state, {
    attackerControllerId: "p1",
    attackerCardId: "attacker",
    targetCardId: "defender"
  });
  const result = resolveBattle(state, attack);
  const commands = bridge.handleEvent({ eventType: "BATTLE_RESOLVED", ...result });

  assert.equal(result.type, "ATTACKER_DESTROYED");
  assert.deepEqual(commands.map((command) => command.action), ["destruction", "damage_reaction"]);
  assert.equal(commands[0].monsterId, "test-warrior");
  assert.equal(commands[1].payload.opponentCardId, "attacker");
});

test("two cards using the same monster profile receive independent actor IDs", () => {
  const registry = createMonsterPresentationRegistry();
  registry.register({
    monster_id: "shared-profile",
    profile_status: "placeholder",
    asset_rights: "original",
    animation_set: { summon: "Summon" }
  });
  const bridge = createDuelPresentationBridge({
    registry,
    cardCatalog: { card_alpha: "shared-profile", card_beta: "shared-profile" }
  });

  const first = bridge.handleEvent({
    type: "MONSTER_SUMMONED",
    cardId: "card_alpha",
    playerId: "p1",
    zone: "monster_1"
  })[0];
  const second = bridge.handleEvent({
    type: "MONSTER_SUMMONED",
    cardId: "card_beta",
    playerId: "p2",
    zone: "monster_3"
  })[0];

  assert.equal(first.monsterId, second.monsterId);
  assert.equal(first.actorId, "card_alpha");
  assert.equal(second.actorId, "card_beta");
});

test("authoritative monster removal emits despawn for the exact card instance", () => {
  const bridge = setup();
  const commands = bridge.handleEvent({
    type: "MONSTER_REMOVED",
    cardId: "card_1",
    reason: "sent_to_graveyard"
  });
  assert.equal(commands.length, 1);
  assert.equal(commands[0].action, "despawn");
  assert.equal(commands[0].actorId, "card_1");
  assert.equal(commands[0].payload.reason, "sent_to_graveyard");
});

test("authoritative monster zone movement emits a walk command to the new anchor", () => {
  const bridge = setup();
  const commands = bridge.handleEvent({
    type: "MONSTER_MOVED",
    cardId: "card_1",
    playerId: "p2",
    zone: "monster_4",
    reason: "effect_reposition"
  });
  assert.equal(commands.length, 1);
  assert.equal(commands[0].action, "walk");
  assert.equal(commands[0].actorId, "card_1");
  assert.equal(commands[0].payload.playerId, "p2");
  assert.equal(commands[0].payload.zone, "monster_4");
  assert.equal(commands[0].payload.movementReason, "effect_reposition");
});

test("authoritative monster orientation change emits a turn command", () => {
  const bridge = setup();
  const commands = bridge.handleEvent({
    type: "MONSTER_TURNED",
    cardId: "card_1",
    playerId: "p1",
    facing: "opponent",
    reason: "player_command"
  });
  assert.equal(commands.length, 1);
  assert.equal(commands[0].action, "turn");
  assert.equal(commands[0].actorId, "card_1");
  assert.equal(commands[0].payload.facing, "opponent");
  assert.equal(commands[0].payload.reason, "player_command");
});
