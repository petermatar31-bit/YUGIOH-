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

function isDarkMagicianSearchTarget(card) {
  const type = card.card_type ?? card.type;
  return (type === "monster" && card.name === "Dark Magician") ||
    (["spell", "trap"].includes(type) && listsDarkMagician(card));
}

function wasDarkMagicianSummonedThisTurn(state, controllerId) {
  return state.eventLog.some((event) =>
    event.type === "MONSTER_SUMMONED" &&
    event.playerId === controllerId &&
    event.turnNumber === state.turnNumber &&
    event.cardName === "Dark Magician"
  );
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

function freeMonsterZone(player) {
  const occupied = new Set(player.field
    .filter((card) => (card.card_type ?? card.type) === "monster")
    .map((card) => card.zone)
    .filter((zone) => /^monster_[1-5]$/.test(String(zone))));
  for (let slot = 1; slot <= 5; slot += 1) {
    if (!occupied.has(`monster_${slot}`)) return `monster_${slot}`;
  }
  return null;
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

  // Dark Magical Circle: on activation, inspect only the top three cards.
  registry.register("dark_magical_circle_activation_search", ({ state, controllerId, parameters }) => {
    const controller = playerFor(state, controllerId);
    const topThree = controller.deck.slice(0, 3);
    const chosenId = parameters.selectedCardId;
    const chosenIndex = topThree.findIndex((card) => card.id === chosenId && isDarkMagicianSearchTarget(card));
    if (chosenIndex < 0) return { addedCardId: null, inspectedCardIds: topThree.map((card) => card.id) };

    const [chosen] = controller.deck.splice(chosenIndex, 1);
    controller.hand.push(chosen);
    const remaining = topThree.filter((card) => card.id !== chosenId);
    const requestedOrder = parameters.remainingOrderCardIds;
    if (Array.isArray(requestedOrder)) {
      const validOrder = requestedOrder.length === remaining.length &&
        new Set(requestedOrder).size === remaining.length &&
        requestedOrder.every((id) => remaining.some((card) => card.id === id));
      if (!validOrder) throw new Error("Remaining top-card order must contain each unchosen inspected card exactly once.");
      const ordered = requestedOrder.map((id) => remaining.find((card) => card.id === id));
      controller.deck.splice(0, remaining.length, ...ordered);
    }
    return { addedCardId: chosen.id, inspectedCardIds: topThree.map((card) => card.id) };
  });

  // Dark Magical Circle: after Dark Magician is summoned, target an opponent
  // card and banish it. Trigger scheduling is still driven by the caller.
  registry.register("dark_magical_circle_summon_banish", ({ state, controllerId, sourceCardId, targets }) => {
    const controller = playerFor(state, controllerId);
    const circle = controller.field.find((card) => card.id === sourceCardId &&
      card.name === "Dark Magical Circle" && isFaceUp(card));
    if (!circle || !wasDarkMagicianSummonedThisTurn(state, controllerId)) {
      throw new Error("Dark Magical Circle must be face-up when Dark Magician is summoned to your field this turn.");
    }
    const targetId = targets[0]?.cardId;
    const opponent = state.players.find((entry) => entry.id !== controllerId);
    const target = opponent?.field.find((card) => card.id === targetId);
    if (!target) throw new Error("Select one card your opponent controls.");
    opponent.field = opponent.field.filter((card) => card.id !== target.id);
    opponent.banished.push(target);
    return { banishedCardId: target.id };
  });

  // Eternal Soul: Special Summon 1 "Dark Magician" from the hand or GY.
  // This is a Trap effect, so it is not restricted to the controller's Main Phase.
  registry.register("eternal_soul_special_summon_dark_magician", ({ state, controllerId, sourceCardId, parameters }) => {
    const controller = playerFor(state, controllerId);
    const eternalSoul = controller.field.find((card) => card.id === sourceCardId &&
      card.name === "Eternal Soul" && isFaceUp(card));
    if (!eternalSoul) throw new Error("Eternal Soul must be face-up in its controller's Spell & Trap Zone.");
    const fromZone = parameters.fromZone;
    if (!["hand", "graveyard"].includes(fromZone)) {
      throw new Error("Choose Dark Magician from the hand or Graveyard.");
    }
    const source = controller[fromZone];
    const cardId = parameters.selectedCardId;
    const index = source.findIndex((card) => card.id === cardId &&
      card.name === "Dark Magician" && (card.card_type ?? card.type) === "monster");
    if (index < 0) throw new Error("Choose a Dark Magician in the selected zone.");
    const zone = freeMonsterZone(controller);
    if (!zone) throw new Error("No free Main Monster Zone for Dark Magician.");
    const [card] = source.splice(index, 1);
    const summoned = {
      ...card,
      ownerId: card.ownerId ?? controllerId,
      zone,
      position: "attack",
      face_up: true,
      hasAttackedThisTurn: false
    };
    controller.field.push(summoned);
    state.eventLog.push({
      type: "MONSTER_SUMMONED",
      summonType: "SPECIAL_SUMMON",
      playerId: controllerId,
      turnNumber: state.turnNumber,
      cardId: summoned.id,
      cardName: summoned.name,
      zone,
      fromZone
    });
    return { summonedCardId: summoned.id, fromZone, zone };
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
