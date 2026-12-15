/**
 * Initial summon-system prototype.
 *
 * This is not a complete official Yu-Gi-Oh! TCG summon/ruling implementation.
 * It covers basic Normal Summon, Tribute Summon, Set, and a controlled
 * Special Summon hook. Extra Deck mechanics and card-specific exceptions
 * must be added with authoritative rules research and tests.
 */

const MAIN_PHASES = new Set(["MAIN1", "MAIN2"]);
const MONSTER_ZONE_COUNT = 5;

function getPlayer(state, playerId) {
  const player = state.players.find((entry) => entry.id === playerId);
  if (!player) throw new Error(`Unknown player: ${playerId}`);
  return player;
}

function assertMainPhase(state, playerId) {
  if (state.turnPlayerId !== playerId) throw new Error("Only the turn player can perform this summon.");
  if (!MAIN_PHASES.has(state.phase)) throw new Error("Summoning is not available in this phase in this prototype.");
  if (state.chain.length) throw new Error("Cannot summon while a chain is open.");
}

function monsterLevel(card) {
  const level = card.level ?? card.monster?.level;
  if (!Number.isInteger(level) || level < 1) throw new Error("Monster has no valid Level.");
  return level;
}

function tributeRequirement(card) {
  const level = monsterLevel(card);
  if (level <= 4) return 0;
  if (level <= 6) return 1;
  return 2;
}

function monsterCards(player) {
  return player.field.filter((card) => (card.card_type ?? card.type) === "monster");
}

function freeMonsterZone(player) {
  const cards = monsterCards(player);
  if (cards.length >= MONSTER_ZONE_COUNT) return null;
  const occupied = new Set(
    cards
      .map((card) => String(card.zone ?? ""))
      .filter((zone) => /^monster_[1-5]$/.test(zone))
      .map((zone) => Number(zone.slice(8)))
  );
  // Older prototype fixtures may have monsters without an explicit zone.
  // Reserve the first available slots for those cards.
  for (const card of cards.filter((entry) => !/^monster_[1-5]$/.test(String(entry.zone ?? "")))) {
    for (let slot = 1; slot <= MONSTER_ZONE_COUNT; slot += 1) {
      if (!occupied.has(slot)) {
        occupied.add(slot);
        break;
      }
    }
  }
  for (let slot = 1; slot <= MONSTER_ZONE_COUNT; slot += 1) {
    if (!occupied.has(slot)) return `monster_${slot}`;
  }
  return null;
}

function removeFromHand(player, cardId) {
  const index = player.hand.findIndex((card) => card.id === cardId);
  if (index < 0) throw new Error("Monster is not in the player's hand.");
  return player.hand.splice(index, 1)[0];
}

function tributeOwnMonsters(player, tributeIds, required) {
  if (!Array.isArray(tributeIds) || tributeIds.length !== required) {
    throw new Error(`This prototype requires exactly ${required} tribute(s).`);
  }
  const uniqueIds = new Set(tributeIds);
  if (uniqueIds.size !== tributeIds.length) throw new Error("A monster cannot be tributed twice.");
  const cards = tributeIds.map((id) => {
    const card = player.field.find((entry) => entry.id === id);
    if (!card || (card.card_type ?? card.type) !== "monster") {
      throw new Error(`Tribute ${id} is not one of your monsters on the field.`);
    }
    return card;
  });
  player.field = player.field.filter((card) => !uniqueIds.has(card.id));
  player.graveyard.push(...cards);
  return cards;
}

function placeMonster(player, card, position, faceUp) {
  const zone = freeMonsterZone(player);
  if (!zone) throw new Error("No free Main Monster Zone.");
  const placed = {
    ...card,
    card_type: "monster",
    zone,
    position,
    face_up: faceUp,
    hasAttackedThisTurn: false
  };
  player.field.push(placed);
  return placed;
}

function recordSummon(state, type, playerId, card, details = {}) {
  const event = {
    type: "MONSTER_SUMMONED",
    summonType: type,
    playerId,
    turnNumber: state.turnNumber,
    cardId: card.id,
    cardName: card.name,
    zone: card.zone,
    ...details
  };
  state.eventLog.push(event);
  return event;
}

export function normalSummon(state, { playerId, cardId, tributeIds = [] }) {
  assertMainPhase(state, playerId);
  const player = getPlayer(state, playerId);
  if (state.normalSummonUsedByPlayer?.[playerId]) {
    throw new Error("Normal Summon/Set has already been used this turn.");
  }
  const card = player.hand.find((entry) => entry.id === cardId);
  if (!card || (card.card_type ?? card.type) !== "monster") {
    throw new Error("Card is not a monster in the hand.");
  }
  const required = tributeRequirement(card);
  if (required !== tributeIds.length) {
    throw new Error(`Level ${monsterLevel(card)} requires ${required} tribute(s) in this prototype.`);
  }
  if (!freeMonsterZone(player) && required === 0) throw new Error("No free Main Monster Zone.");
  const tributed = tributeOwnMonsters(player, tributeIds, required);
  if (!freeMonsterZone(player)) throw new Error("Tributes did not free a Main Monster Zone.");
  const summonedCard = removeFromHand(player, cardId);
  const placed = placeMonster(player, summonedCard, "attack", true);
  state.normalSummonUsedByPlayer[playerId] = true;
  return recordSummon(state, required ? "TRIBUTE_SUMMON" : "NORMAL_SUMMON", playerId, placed, {
    tributedCardIds: tributed.map((entry) => entry.id)
  });
}

export function setMonster(state, { playerId, cardId, tributeIds = [] }) {
  assertMainPhase(state, playerId);
  const player = getPlayer(state, playerId);
  if (state.normalSummonUsedByPlayer?.[playerId]) {
    throw new Error("Normal Summon/Set has already been used this turn.");
  }
  const card = player.hand.find((entry) => entry.id === cardId);
  if (!card || (card.card_type ?? card.type) !== "monster") {
    throw new Error("Card is not a monster in the hand.");
  }
  const required = tributeRequirement(card);
  if (required !== tributeIds.length) {
    throw new Error(`Level ${monsterLevel(card)} requires ${required} tribute(s) in this prototype.`);
  }
  if (!freeMonsterZone(player) && required === 0) throw new Error("No free Main Monster Zone.");
  const tributed = tributeOwnMonsters(player, tributeIds, required);
  if (!freeMonsterZone(player)) throw new Error("Tributes did not free a Main Monster Zone.");
  const setCard = removeFromHand(player, cardId);
  const placed = placeMonster(player, setCard, "defense", false);
  state.normalSummonUsedByPlayer[playerId] = true;
  return recordSummon(state, required ? "TRIBUTE_SET" : "SET_MONSTER", playerId, placed, {
    tributedCardIds: tributed.map((entry) => entry.id)
  });
}

/**
 * Special Summon uses an engine-owned legality callback so card data cannot
 * decide its own legality. This hook is intentionally generic; actual
 * summoning procedures and restrictions must be implemented as trusted
 * rules modules before real cards use it.
 */
export function specialSummon(state, {
  playerId,
  cardId,
  fromZone = "hand",
  position = "attack",
  canSpecialSummon
}) {
  assertMainPhase(state, playerId);
  if (typeof canSpecialSummon !== "function") {
    throw new Error("A trusted Special Summon legality rule is required.");
  }
  if (!["attack", "defense"].includes(position)) throw new Error("Invalid battle position.");
  const player = getPlayer(state, playerId);
  const source = player[fromZone];
  if (!Array.isArray(source)) throw new Error("Unsupported Special Summon source zone.");
  const card = source.find((entry) => entry.id === cardId);
  if (!card || (card.card_type ?? card.type) !== "monster") {
    throw new Error("Monster was not found in the selected source zone.");
  }
  if (!canSpecialSummon({ state, playerId, card, fromZone })) {
    throw new Error("The Special Summon procedure says this summon is not legal.");
  }
  if (!freeMonsterZone(player)) throw new Error("No free Main Monster Zone.");
  const index = source.findIndex((entry) => entry.id === cardId);
  const [removed] = source.splice(index, 1);
  const placed = placeMonster(player, removed, position, true);
  return recordSummon(state, "SPECIAL_SUMMON", playerId, placed, { fromZone });
}
