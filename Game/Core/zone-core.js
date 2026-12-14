/**
 * Prototype zone actions for the browser duel.
 * Every move is explicit and keeps each card instance in one authoritative zone.
 * This is not a complete official TCG rules implementation.
 */
const MAIN_PHASES = new Set(["MAIN1", "MAIN2"]);
const playerFor = (state, id) => {
  const player = state.players.find((entry) => entry.id === id);
  if (!player) throw new Error("Unknown player: " + id);
  return player;
};
const isMonster = (card) => (card.card_type ?? card.type) === "monster";
const isSpell = (card) => (card.card_type ?? card.type) === "spell";
const isTrap = (card) => (card.card_type ?? card.type) === "trap";
function assertMainPhase(state, playerId) {
  if (state.turnPlayerId !== playerId) throw new Error("Only the turn player can perform this action.");
  if (!MAIN_PHASES.has(state.phase)) throw new Error("This action is only available in a Main Phase.");
  if (state.chain.length) throw new Error("Cannot move cards while a chain is open.");
}
function freeZone(player, prefix, count) {
  const occupied = new Set(player.field.map((card) => card.zone).filter((zone) => new RegExp("^" + prefix + "[1-" + count + "]$").test(String(zone))));
  for (let i = 1; i <= count; i += 1) if (!occupied.has(prefix + i)) return prefix + i;
  return null;
}
export function setSpellTrap(state, { playerId, cardId }) {
  assertMainPhase(state, playerId);
  const player = playerFor(state, playerId);
  const card = player.hand.find((entry) => entry.id === cardId);
  if (!card || !isTrap(card)) throw new Error("Select a Trap Card in your hand.");
  const zone = freeZone(player, "spell_trap_", 5);
  if (!zone) throw new Error("All five Spell & Trap Zones are occupied.");
  player.hand = player.hand.filter((entry) => entry.id !== cardId);
  player.field.push({ ...card, zone, position: "set", face_up: false });
  state.eventLog.push({ type: "CARD_SET", playerId, cardId, zone });
  return { cardId, zone };
}
export function activateFieldSpell(state, { playerId, cardId }) {
  assertMainPhase(state, playerId);
  const player = playerFor(state, playerId);
  const card = player.hand.find((entry) => entry.id === cardId);
  if (!card || !isSpell(card) || card.spell_kind !== "field") throw new Error("Select a Field Spell in your hand.");
  const previous = player.field.find((entry) => entry.zone === "field_spell");
  if (previous) {
    player.field = player.field.filter((entry) => entry.id !== previous.id);
    player.graveyard.push(previous);
  }
  player.hand = player.hand.filter((entry) => entry.id !== cardId);
  player.field.push({ ...card, zone: "field_spell", position: "face_up", face_up: true });
  state.eventLog.push({ type: "FIELD_SPELL_ACTIVATED", playerId, cardId, replacedCardId: previous?.id ?? null });
  return { cardId, replacedCardId: previous?.id ?? null };
}
export function moveFieldCard(state, { playerId, cardId, destination }) {
  assertMainPhase(state, playerId);
  if (!["graveyard", "banished"].includes(destination)) throw new Error("Unsupported destination zone.");
  const player = playerFor(state, playerId);
  const card = player.field.find((entry) => entry.id === cardId);
  if (!card) throw new Error("Select one of your cards on the field.");
  player.field = player.field.filter((entry) => entry.id !== cardId);
  player[destination].push(card);
  state.eventLog.push({ type: "CARD_MOVED", playerId, cardId, from: card.zone, to: destination });
  return { cardId, destination };
}
export function recoverTopCard(state, { playerId, fromZone }) {
  assertMainPhase(state, playerId);
  if (!["graveyard", "banished"].includes(fromZone)) throw new Error("Recovery source must be the Graveyard or Banished Zone.");
  const player = playerFor(state, playerId);
  const card = player[fromZone].pop();
  if (!card) throw new Error("That zone is empty.");
  player.hand.push(card);
  state.eventLog.push({ type: "CARD_RECOVERED", playerId, cardId: card.id, from: fromZone, to: "hand" });
  return { cardId: card.id, fromZone };
}
export function specialSummonExtraDeckPrototype(state, { playerId, cardId, canSpecialSummon }) {
  assertMainPhase(state, playerId);
  if (typeof canSpecialSummon !== "function") throw new Error("A trusted Extra Deck summon rule is required.");
  const player = playerFor(state, playerId);
  const card = player.extraDeck.find((entry) => entry.id === cardId);
  if (!card || !isMonster(card)) throw new Error("Select a monster in your Extra Deck.");
  if (!canSpecialSummon({ state, playerId, card: structuredClone(card) })) throw new Error("The prototype summon rule rejected this summon.");
  const occupiedExtraZones = new Set(state.players.flatMap((participant) => participant.field.map((entry) => entry.zone)).filter((zone) => /^extra_monster_[1-2]$/.test(String(zone))));
  const zone = ["extra_monster_1", "extra_monster_2"].find((candidate) => !occupiedExtraZones.has(candidate));
  if (!zone) throw new Error("Both shared Extra Monster Zones are occupied.");
  player.extraDeck = player.extraDeck.filter((entry) => entry.id !== cardId);
  player.field.push({ ...card, ownerId: playerId, zone, position: "attack", face_up: true, hasAttackedThisTurn: false });
  state.eventLog.push({ type: "MONSTER_SUMMONED", summonType: "EXTRA_DECK_TEST_SUMMON", playerId, cardId, zone, fromZone: "extraDeck" });
  return { cardId, zone };
}
