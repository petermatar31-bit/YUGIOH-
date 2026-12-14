/**
 * Main/Extra/Side Deck lifecycle foundation.
 * This module handles deck construction, validation, shuffling and drawing.
 * It does not implement card effects, banlists, or full official TCG rulings.
 */
const clone = (value) => JSON.parse(JSON.stringify(value));

export function validateDeck({ main = [], extra = [], side = [] } = {}) {
  const errors = [];
  if (!Array.isArray(main) || main.length < 40 || main.length > 60) {
    errors.push("Main Deck must contain 40–60 cards.");
  }
  if (!Array.isArray(extra) || extra.length > 15) {
    errors.push("Extra Deck must contain 0–15 cards.");
  }
  if (!Array.isArray(side) || side.length > 15) {
    errors.push("Side Deck must contain 0–15 cards.");
  }
  const all = [...(Array.isArray(main) ? main : []), ...(Array.isArray(extra) ? extra : []), ...(Array.isArray(side) ? side : [])];
  const ids = all.map((card) => card?.id);
  if (ids.some((id) => typeof id !== "string" || !id.trim())) errors.push("Every card needs a non-empty string ID.");
  if (new Set(ids).size !== ids.length) errors.push("Card instance IDs must be unique across all decks.");
  return { valid: errors.length === 0, errors };
}

export function shuffleDeck(cards, rng = Math.random) {
  if (!Array.isArray(cards)) throw new Error("Deck must be an array.");
  if (typeof rng !== "function") throw new Error("Random generator must be a function.");
  const shuffled = clone(cards);
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const value = rng();
    if (!(value >= 0 && value < 1)) throw new Error("Random generator must return values in [0, 1).");
    const j = Math.floor(value * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/** Draws as many cards as possible and reports whether the player ran out. */
export function drawCards(player, amount = 1) {
  if (!player || !Array.isArray(player.deck) || !Array.isArray(player.hand)) {
    throw new Error("Player must have deck and hand arrays.");
  }
  if (!Number.isInteger(amount) || amount < 1) throw new Error("Draw amount must be a positive integer.");
  const drawn = player.deck.splice(0, amount);
  player.hand.push(...drawn);
  return {
    drawnCardIds: drawn.map((card) => card.id),
    requested: amount,
    drawn: drawn.length,
    deckOut: drawn.length < amount,
    remaining: player.deck.length,
  };
}

export function prepareDuelDecks(player, opponent, { rng = Math.random, openingHandSize = 5 } = {}) {
  if (!player || !opponent || player.id === opponent.id) throw new Error("Two distinct players are required.");
  if (!Number.isInteger(openingHandSize) || openingHandSize < 0) throw new Error("Opening hand size must be a non-negative integer.");
  for (const participant of [player, opponent]) {
    const validation = validateDeck(participant.decks);
    if (!validation.valid) throw new Error(`${participant.id} deck invalid: ${validation.errors.join(" ")}`);
    participant.deck = shuffleDeck(participant.decks.main, rng);
    participant.extraDeck = clone(participant.decks.extra ?? []);
    participant.sideDeck = clone(participant.decks.side ?? []);
    participant.hand = [];
    participant.graveyard ??= [];
    participant.banished ??= [];
    const result = drawCards(participant, openingHandSize);
    if (result.deckOut) throw new Error(`${participant.id} does not have enough cards for the opening hand.`);
  }
  return {
    player: { id: player.id, handCount: player.hand.length, deckCount: player.deck.length },
    opponent: { id: opponent.id, handCount: opponent.hand.length, deckCount: opponent.deck.length },
  };
}
