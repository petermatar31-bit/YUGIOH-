/**
 * Dark Magician strategy effects for the modular duel core.
 * Includes Soul Servant's GY draw effect and Magician's Navigation's
 * GY effect-negation application.
 */

function playerFor(state, playerId) {
  const player = state.players.find((entry) => entry.id === playerId);
  if (!player) throw new Error(`Unknown player: ${playerId}`);
  return player;
}

function isQualifyingName(name) {
  return name === "Dark Magician" ||
    name === "Dark Magician Girl" ||
    (typeof name === "string" && name.includes("Palladium"));
}

function isFaceUp(card) {
  return card && card.faceDown !== true && card.face_down !== true && card.face_up !== false;
}

export function countSoulServantNames(state) {
  const names = new Set();
  for (const player of state.players) {
    for (const card of player.field) {
      if (isFaceUp(card) && (card.type === "monster" || card.card_type === "monster") && isQualifyingName(card.name)) names.add(card.name);
    }
    for (const card of player.graveyard) {
      if ((card.type === "monster" || card.card_type === "monster") && isQualifyingName(card.name)) names.add(card.name);
    }
  }
  return names;
}

export function registerDarkMagicianEffects(registry) {
  if (!registry || typeof registry.register !== "function") throw new Error("A valid effect registry is required.");

  registry.register("soul_servant_gy_draw", ({ state, controllerId, sourceCardId }) => {
    if (!sourceCardId) throw new Error("Soul Servant sourceCardId is required.");
    const controller = playerFor(state, controllerId);
    const sourceIndex = controller.graveyard.findIndex((card) => card.id === sourceCardId && card.name === "Soul Servant");
    if (sourceIndex < 0) throw new Error("Soul Servant must still be in its controller's Graveyard.");
    const drawCount = countSoulServantNames(state).size;
    if (drawCount < 1) throw new Error("Soul Servant cannot resolve: no qualifying monster names are present.");
    if (controller.deck.length < drawCount) throw new Error("Soul Servant cannot resolve: not enough cards remain in the Deck.");
    const [soulServant] = controller.graveyard.splice(sourceIndex, 1);
    controller.banished.push(soulServant);
    const drawn = controller.deck.splice(0, drawCount);
    controller.hand.push(...drawn);
    return { banishedCardId: soulServant.id, drawnCardIds: drawn.map((card) => card.id), drawCount };
  });

  registry.register("magicians_navigation_gy_negate", ({ state, controllerId, sourceCardId, targets }) => {
    if (!sourceCardId) throw new Error("Magician's Navigation sourceCardId is required.");
    const controller = playerFor(state, controllerId);
    const sourceIndex = controller.graveyard.findIndex((card) => card.id === sourceCardId && card.name === "Magician's Navigation");
    if (sourceIndex < 0) throw new Error("Magician's Navigation must still be in its controller's Graveyard.");
    const targetId = targets[0]?.cardId;
    if (!targetId) throw new Error("Select one face-up opponent Spell/Trap.");
    const opponent = state.players.find((entry) => entry.id !== controllerId);
    const target = opponent.field.find((card) => card.id === targetId);
    if (!target || !["spell", "trap"].includes(target.card_type ?? target.type) || !isFaceUp(target)) {
      throw new Error("Target must still be a face-up Spell/Trap controlled by the opponent.");
    }
    const [navigation] = controller.graveyard.splice(sourceIndex, 1);
    controller.banished.push(navigation);
    state.effectNegations.push({ cardId: targetId, byCardId: sourceCardId, expiresAtTurn: state.turnNumber });
    return { banishedCardId: navigation.id, negatedCardId: targetId, expiresAtTurn: state.turnNumber };
  });

  return registry;
}
