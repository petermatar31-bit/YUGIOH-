/**
 * Advanced summon procedure framework.
 *
 * This is a rules-plugin interface for Ritual, Fusion, Synchro, Xyz, Link,
 * and Pendulum summons. It deliberately does not guess material recipes.
 * A trusted rules module must validate the exact card-specific procedure
 * and return a material movement plan. Full official mechanics remain TODO.
 */

const METHODS = new Set(["RITUAL", "FUSION", "SYNCHRO", "XYZ", "LINK", "PENDULUM"]);
const EXTRA_DECK_METHODS = new Set(["FUSION", "SYNCHRO", "XYZ", "LINK"]);
const VALID_SOURCES = new Set(["hand", "field", "extraDeck"]);
const VALID_DESTINATIONS = new Set(["graveyard", "banished", "faceup_extra_deck", "overlay"]);

function playerFor(state, id) {
  const player = state.players.find((entry) => entry.id === id);
  if (!player) throw new Error(`Unknown player: ${id}`);
  return player;
}

function getSource(player, zone) {
  if (!VALID_SOURCES.has(zone)) throw new Error(`Unsupported source zone: ${zone}`);
  if (!Array.isArray(player[zone])) throw new Error(`Player zone is not initialized: ${zone}`);
  return player[zone];
}

function isMonster(card) {
  return (card.card_type ?? card.type) === "monster";
}

function findFreeMainZone(player) {
  const occupied = new Set(player.field
    .filter(isMonster)
    .map((card) => card.zone)
    .filter((zone) => /^monster_[1-5]$/.test(String(zone))));
  for (let slot = 1; slot <= 5; slot += 1) {
    if (!occupied.has(`monster_${slot}`)) return `monster_${slot}`;
  }
  return null;
}

function assertDestinationZone(player, zone, materialIds = []) {
  if (/^monster_[1-5]$/.test(String(zone))) {
    if (player.field.some((card) => card.zone === zone && !materialIds.includes(card.id))) throw new Error(`Monster Zone is occupied: ${zone}`);
    return;
  }
  if (/^extra_monster_[1-2]$/.test(String(zone))) {
    if (player.field.some((card) => card.zone === zone && !materialIds.includes(card.id))) throw new Error(`Extra Monster Zone is occupied: ${zone}`);
    return;
  }
  throw new Error("Summon procedure returned an unsupported destination zone.");
}

export function createAdvancedSummonRegistry() {
  const procedures = new Map();
  return {
    register(method, validator) {
      const key = String(method).toUpperCase();
      if (!METHODS.has(key) || typeof validator !== "function") {
        throw new Error("Register a supported summon method with a trusted validator.");
      }
      if (procedures.has(key)) throw new Error(`Summon procedure already registered: ${key}`);
      procedures.set(key, validator);
    },
    get(method) {
      return procedures.get(String(method).toUpperCase());
    },
    has(method) {
      return procedures.has(String(method).toUpperCase());
    }
  };
}

/**
 * Validator returns:
 * {
 *   legal: true,
 *   destinationZone: "monster_1" | "extra_monster_1" | ...,
 *   position: "attack" | "defense",
 *   materialMoves: [{ cardId, fromZone, destination, attachToCardId? }]
 * }
 *
 * For Xyz materials, use destination "overlay" and attachToCardId equal to
 * the summoned monster's card ID. For Pendulum cards leaving the field,
 * the validator may return destination "faceup_extra_deck".
 */
export function advancedSummon(state, {
  playerId,
  cardId,
  method,
  fromZone,
  materialIds = [],
  registry
}) {
  const normalizedMethod = String(method).toUpperCase();
  if (!METHODS.has(normalizedMethod)) throw new Error("Unsupported advanced summon method.");
  if (state.turnPlayerId !== playerId) throw new Error("Only the turn player can perform this summon.");
  if (!["MAIN1", "MAIN2"].includes(state.phase)) throw new Error("Advanced summons are only available in a Main Phase in this prototype.");
  if (state.chain.length) throw new Error("Cannot summon while a chain is open.");
  if (!registry?.has(normalizedMethod)) throw new Error(`No trusted rules procedure registered for ${normalizedMethod}.`);

  const player = playerFor(state, playerId);
  const requiredSource = EXTRA_DECK_METHODS.has(normalizedMethod) ? "extraDeck" : fromZone;
  if (normalizedMethod === "RITUAL" && requiredSource !== "hand") {
    throw new Error("Ritual Monster must be selected from the hand in this prototype.");
  }
  if (normalizedMethod === "PENDULUM" && !["hand", "extraDeck"].includes(requiredSource)) {
    throw new Error("Pendulum Summon source must be hand or Extra Deck.");
  }
  if (!requiredSource) throw new Error("Specify the source zone for this summon.");
  const source = getSource(player, requiredSource);
  const summonedCard = source.find((card) => card.id === cardId);
  if (!summonedCard || !isMonster(summonedCard)) throw new Error("Summoned monster not found in its required source zone.");
  if (normalizedMethod === "PENDULUM" && requiredSource === "extraDeck" && summonedCard.face_up !== true) {
    throw new Error("Only a face-up Pendulum Monster in the Extra Deck can be selected by this prototype.");
  }

  if (!Array.isArray(materialIds) || new Set(materialIds).size !== materialIds.length) {
    throw new Error("Material IDs must be a unique list.");
  }
  const materialCards = materialIds.map((id) => {
    for (const zone of ["hand", "field"]) {
      const card = player[zone].find((entry) => entry.id === id);
      if (card) return { card, zone };
    }
    throw new Error(`Material not found in hand or field: ${id}`);
  });
  if (materialIds.includes(cardId)) throw new Error("Summoned card cannot also be a material.");

  const validator = registry.get(normalizedMethod);
  const plan = validator({
    state,
    playerId,
    method: normalizedMethod,
    summonedCard: structuredClone(summonedCard),
    fromZone: requiredSource,
    materials: materialCards.map(({ card, zone }) => ({ card: structuredClone(card), fromZone: zone }))
  });

  if (!plan || plan.legal !== true) throw new Error(plan?.reason ?? `The ${normalizedMethod} procedure rejected this summon.`);
  if (!Array.isArray(plan.materialMoves)) throw new Error("Summon procedure must return materialMoves.");
  if (plan.materialMoves.length !== materialCards.length) throw new Error("Every selected material must have exactly one destination.");
  if (!["attack", "defense"].includes(plan.position ?? "attack")) throw new Error("Invalid summon battle position.");
  assertDestinationZone(player, plan.destinationZone, materialIds);

  const moveById = new Map();
  for (const move of plan.materialMoves) {
    if (!move || !materialIds.includes(move.cardId) || moveById.has(move.cardId)) {
      throw new Error("Invalid or duplicate material movement instruction.");
    }
    if (!VALID_SOURCES.has(move.fromZone) || !VALID_DESTINATIONS.has(move.destination)) {
      throw new Error("Invalid material source or destination.");
    }
    const original = materialCards.find((entry) => entry.card.id === move.cardId);
    if (!original || original.zone !== move.fromZone) throw new Error("Material source does not match selected material.");
    if (move.destination === "overlay" && move.attachToCardId !== cardId) {
      throw new Error("Overlay materials must attach to the summoned Xyz monster.");
    }
    moveById.set(move.cardId, move);
  }
  if (moveById.size !== materialIds.length) throw new Error("Missing material movement instruction.");

  // All legality checks complete. Mutate zones only after validation.
  for (const { card, zone } of materialCards) {
    player[zone] = player[zone].filter((entry) => entry.id !== card.id);
  }
  const summonedIndex = source.findIndex((card) => card.id === cardId);
  const [placedCard] = source.splice(summonedIndex, 1);

  for (const { card } of materialCards) {
    const move = moveById.get(card.id);
    if (move.destination === "graveyard") player.graveyard.push(card);
    else if (move.destination === "banished") player.banished.push(card);
    else if (move.destination === "faceup_extra_deck") {
      player.extraDeck.push({ ...card, face_up: true });
    } else if (move.destination === "overlay") {
      placedCard.overlayMaterials ??= [];
      placedCard.overlayMaterials.push(card);
    }
  }

  const placed = {
    ...placedCard,
    card_type: "monster",
    zone: plan.destinationZone,
    position: plan.position ?? "attack",
    face_up: true,
    hasAttackedThisTurn: false
  };
  player.field.push(placed);

  const event = {
    type: "MONSTER_SUMMONED",
    summonType: `${normalizedMethod}_SUMMON`,
    playerId,
    cardId,
    zone: placed.zone,
    materialIds: [...materialIds],
    fromZone: requiredSource
  };
  state.eventLog.push(event);
  return event;
}

export const ADVANCED_SUMMON_METHODS = Object.freeze([...METHODS]);
