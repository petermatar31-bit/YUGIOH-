/**
 * Dark Magician strategy effects for the modular duel core.
 * Activation costs are paid when an effect is activated; effects are
 * rechecked and applied when their chain links resolve.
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


function cardText(card) {
  return card.text ?? card.effectText ?? card.effect_text ?? card.description ?? card.card_text ?? "";
}

function listsDarkMagician(card) {
  return typeof cardText(card) === "string" && cardText(card).includes('"Dark Magician"');
}

function wasNormalSummonedThisTurn(state, cardId, controllerId) {
  return state.eventLog.some((event) =>
    event.type === "MONSTER_SUMMONED" &&
    event.summonType === "NORMAL_SUMMON" &&
    event.cardId === cardId &&
    event.playerId === controllerId &&
    event.turnNumber === state.turnNumber
  );
}

function findNavigationTarget(state, controllerId, targets) {
  const targetId = targets[0]?.cardId;
  if (!targetId) throw new Error("Select one face-up opponent Spell/Trap.");
  const opponent = state.players.find((entry) => entry.id !== controllerId);
  const target = opponent?.field.find((card) => card.id === targetId);
  if (!target || !["spell", "trap"].includes(target.card_type ?? target.type) || !isFaceUp(target)) {
    throw new Error("Target must be a face-up Spell/Trap controlled by the opponent.");
  }
  return target;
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
  if (!registry || typeof registry.register !== "function" || typeof registry.registerActivationCost !== "function") {
    throw new Error("A duel effect registry with activation-cost support is required.");
  }

  // Soul Servant: banish this card from the GY as the activation cost.
  registry.registerActivationCost("soul_servant_gy_draw", ({ state, controllerId, sourceCardId }) => {
    if (!sourceCardId) throw new Error("Soul Servant sourceCardId is required.");
    const controller = playerFor(state, controllerId);
    const index = controller.graveyard.findIndex((card) => card.id === sourceCardId && card.name === "Soul Servant");
    if (index < 0) throw new Error("Soul Servant must be in its controller's Graveyard to activate this effect.");
    const [card] = controller.graveyard.splice(index, 1);
    controller.banished.push(card);
    return { paid: true, banishedCardId: card.id };
  });

  registry.register("soul_servant_gy_draw", ({ state, controllerId }) => {
    const controller = playerFor(state, controllerId);
    const drawCount = countSoulServantNames(state).size;
    if (drawCount < 1) return { drawCount: 0, drawnCardIds: [] };
    const drawn = controller.deck.splice(0, drawCount);
    controller.hand.push(...drawn);
    return { drawnCardIds: drawn.map((card) => card.id), drawCount: drawn.length };
  });

  // Magician's Rod: after its Normal Summon, search a Spell/Trap that
  // specifically mentions "Dark Magician" in its rules text.
  registry.register("magicians_rod_normal_summon_search", ({ state, controllerId, sourceCardId }) => {
    const controller = playerFor(state, controllerId);
    const rod = controller.field.find((card) => card.id === sourceCardId &&
      card.name === "Magician's Rod" && isFaceUp(card));
    if (!rod || !wasNormalSummonedThisTurn(state, sourceCardId, controllerId)) {
      throw new Error("Magician's Rod must be face-up after being Normal Summoned this turn.");
    }
    const index = controller.deck.findIndex((card) =>
      ["spell", "trap"].includes(card.card_type ?? card.type) && listsDarkMagician(card)
    );
    if (index < 0) return { addedCardId: null };
    const [added] = controller.deck.splice(index, 1);
    controller.hand.push(added);
    return { addedCardId: added.id };
  });

  // Navigation: banish this card as cost; select a face-up opposing S/T.
  registry.registerActivationCost("magicians_navigation_gy_negate", ({ state, controllerId, sourceCardId, targets }) => {
    if (!sourceCardId) throw new Error("Magician's Navigation sourceCardId is required.");
    const controller = playerFor(state, controllerId);
    const index = controller.graveyard.findIndex((card) => card.id === sourceCardId && card.name === "Magician's Navigation");
    if (index < 0) throw new Error("Magician's Navigation must be in its controller's Graveyard to activate this effect.");
    const target = findNavigationTarget(state, controllerId, targets);
    const [card] = controller.graveyard.splice(index, 1);
    controller.banished.push(card);
    return { paid: true, banishedCardId: card.id, targetedCardId: target.id };
  });

  registry.register("magicians_navigation_gy_negate", ({ state, controllerId, sourceCardId, targets }) => {
    const target = findNavigationTarget(state, controllerId, targets);
    state.effectNegations.push({ cardId: target.id, byCardId: sourceCardId, expiresAtTurn: state.turnNumber });
    return { negatedCardId: target.id, expiresAtTurn: state.turnNumber };
  });

  return registry;
}
