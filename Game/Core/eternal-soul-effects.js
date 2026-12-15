/**
 * Eternal Soul's once-per-turn Special Summon effect.
 *
 * This handler implements only the activated summon effect. Continuous
 * protection and the leave-field destruction clause are separate mechanics
 * and are deliberately not claimed as implemented here.
 */
function playerFor(state, playerId) {
  const player = state.players.find((entry) => entry.id === playerId);
  if (!player) throw new Error(`Unknown player: ${playerId}`);
  return player;
}

function isFaceUp(card) {
  return card && card.faceDown !== true && card.face_down !== true &&
    card.face_up !== false && card.position !== "set";
}

function freeMainMonsterZone(player) {
  const occupied = new Set(player.field
    .map((card) => card.zone)
    .filter((zone) => /^monster_[1-5]$/.test(String(zone))));
  return ["monster_1", "monster_2", "monster_3", "monster_4", "monster_5"]
    .find((zone) => !occupied.has(zone)) ?? null;
}

export function registerEternalSoulEffects(registry) {
  if (!registry || typeof registry.register !== "function") {
    throw new Error("A duel effect registry is required.");
  }

  registry.register("eternal_soul_special_summon_dark_magician", ({
    state, controllerId, sourceCardId, parameters
  }) => {
    const controller = playerFor(state, controllerId);
    const source = controller.field.find((card) =>
      card.id === sourceCardId &&
      card.name === "Eternal Soul" &&
      isFaceUp(card)
    );
    if (!source) {
      throw new Error("Eternal Soul must remain face-up on your field when this effect resolves.");
    }

    const targetId = parameters.targetCardId;
    if (!targetId) throw new Error("Select a Dark Magician in your hand or Graveyard.");

    const handIndex = controller.hand.findIndex((card) =>
      card.id === targetId && card.name === "Dark Magician" &&
      (card.card_type ?? card.type) === "monster"
    );
    const graveyardIndex = controller.graveyard.findIndex((card) =>
      card.id === targetId && card.name === "Dark Magician" &&
      (card.card_type ?? card.type) === "monster"
    );

    if (handIndex < 0 && graveyardIndex < 0) {
      throw new Error("The selected card must be Dark Magician in your hand or Graveyard.");
    }

    const zone = freeMainMonsterZone(controller);
    if (!zone) throw new Error("You need an available Main Monster Zone.");

    const fromZone = handIndex >= 0 ? "hand" : "graveyard";
    const [card] = controller[fromZone].splice(
      fromZone === "hand" ? handIndex : graveyardIndex, 1
    );
    controller.field.push({
      ...card,
      ownerId: controllerId,
      zone,
      position: "attack",
      face_up: true,
      hasAttackedThisTurn: false
    });

    state.eventLog.push({
      type: "MONSTER_SUMMONED",
      summonType: "SPECIAL_SUMMON",
      playerId: controllerId,
      cardId: card.id,
      cardName: card.name,
      zone,
      fromZone,
      turnNumber: state.turnNumber
    });

    return { cardId: card.id, zone, fromZone };
  });

  return registry;
}
