/**
 * Engine-agnostic Yu-Gi-Oh!-style duel sandbox core.
 *
 * IMPORTANT: This is an early playable-systems prototype, NOT a complete
 * official TCG rules implementation. It intentionally supports a small,
 * explicit set of generic operations. Add official rulings only after
 * authoritative rules research and tests.
 */

const clone = (value) => JSON.parse(JSON.stringify(value));

export function createDuelState({ players, turnPlayerId, phase = "MAIN1" }) {
  if (!Array.isArray(players) || players.length !== 2) {
    throw new Error("A duel requires exactly two players.");
  }
  const ids = new Set(players.map((player) => player.id));
  if (ids.size !== 2 || !ids.has(turnPlayerId)) {
    throw new Error("Players need unique IDs and turnPlayerId must exist.");
  }
  return {
    players: players.map((player) => ({
      id: player.id,
      lifePoints: player.lifePoints ?? 8000,
      deck: clone(player.deck ?? []),
      hand: clone(player.hand ?? []),
      graveyard: clone(player.graveyard ?? []),
      banished: clone(player.banished ?? []),
      extraDeck: clone(player.extraDeck ?? []),
      field: clone(player.field ?? []),
    })),
    turnPlayerId,
    phase,
    turnNumber: 1,
    chain: [],
    eventLog: [],
    usedEffectsThisTurn: [],
    effectNegations: [],
    normalSummonUsedByPlayer: Object.fromEntries(players.map((player) => [player.id, false])),
  };
}

export function createEffectRegistry() {
  const handlers = new Map();
  const activationCosts = new Map();
  const activationChecks = new Map();
  return {
    register(id, handler) {
      if (!id || typeof handler !== "function") throw new Error("Invalid handler.");
      if (handlers.has(id)) throw new Error(`Handler already registered: ${id}`);
      handlers.set(id, handler);
    },
    get(id) {
      return handlers.get(id);
    },
    has(id) {
      return handlers.has(id);
    },
    registerActivationCheck(id, checkActivation) {
      if (!id || typeof checkActivation !== "function") throw new Error("Invalid activation check.");
      if (activationChecks.has(id)) throw new Error(`Activation check already registered: ${id}`);
      activationChecks.set(id, checkActivation);
    },
    checkActivation(id, context) {
      const check = activationChecks.get(id);
      return check ? check(context) : null;
    },
    registerActivationCost(id, payCost) {
      if (!id || typeof payCost !== "function") throw new Error("Invalid activation cost.");
      if (activationCosts.has(id)) throw new Error(`Activation cost already registered: ${id}`);
      activationCosts.set(id, payCost);
    },
    payActivationCost(id, context) {
      const payCost = activationCosts.get(id);
      if (payCost) return payCost(context);
      return null;
    },
  };
}

function playerFor(state, playerId) {
  const player = state.players.find((entry) => entry.id === playerId);
  if (!player) throw new Error(`Unknown player: ${playerId}`);
  return player;
}

function findCard(state, cardId) {
  for (const player of state.players) {
    for (const zone of ["hand", "graveyard", "banished", "field"]) {
      const card = player[zone].find((entry) => entry.id === cardId);
      if (card) return { player, zone, card };
    }
  }
  return null;
}

export function createDefaultEffectRegistry() {
  const registry = createEffectRegistry();

  registry.register("draw", ({ state, controllerId, parameters }) => {
    const amount = parameters.amount ?? 1;
    if (!Number.isInteger(amount) || amount < 1 || amount > 10) {
      throw new Error("draw amount must be an integer from 1 to 10.");
    }
    const player = playerFor(state, controllerId);
    const drawn = player.deck.splice(0, amount);
    player.hand.push(...drawn);
    return { drawnCardIds: drawn.map((card) => card.id) };
  });

  registry.register("gain_life_points", ({ state, controllerId, parameters }) => {
    const amount = parameters.amount;
    if (!Number.isInteger(amount) || amount < 1) throw new Error("Invalid LP amount.");
    const player = playerFor(state, parameters.playerId ?? controllerId);
    player.lifePoints += amount;
    return { playerId: player.id, lifePoints: player.lifePoints };
  });

  registry.register("change_life_points", ({ state, controllerId, parameters }) => {
    const amount = parameters.amount;
    if (!Number.isInteger(amount) || amount === 0) throw new Error("Invalid LP change.");
    const player = playerFor(state, parameters.playerId ?? controllerId);
    player.lifePoints = Math.max(0, player.lifePoints + amount);
    return { playerId: player.id, lifePoints: player.lifePoints };
  });

  registry.register("destroy_card", ({ state, parameters }) => {
    const found = findCard(state, parameters.cardId);
    if (!found || found.zone !== "field") throw new Error("Target is not on the field.");
    found.player.field = found.player.field.filter((card) => card.id !== parameters.cardId);
    found.player.graveyard.push(found.card);
    return { destroyedCardId: found.card.id, ownerId: found.player.id };
  });

  registry.register("modify_monster_stats", ({ state, parameters }) => {
    const found = findCard(state, parameters.cardId);
    if (!found || found.zone !== "field" || found.card.type !== "monster") {
      throw new Error("Target must be a monster on the field.");
    }
    const atk = parameters.atk ?? 0;
    const def = parameters.def ?? 0;
    if (!Number.isInteger(atk) || !Number.isInteger(def)) {
      throw new Error("ATK and DEF changes must be integers.");
    }
    found.card.currentAtk = (found.card.currentAtk ?? found.card.atk ?? 0) + atk;
    found.card.currentDef = (found.card.currentDef ?? found.card.def ?? 0) + def;
    return {
      cardId: found.card.id,
      currentAtk: found.card.currentAtk,
      currentDef: found.card.currentDef,
    };
  });

  return registry;
}

export function activateEffect(state, registry, {
  effect,
  controllerId,
  sourceCardId,
  targets = [],
}) {
  if (!registry.has(effect?.operation?.handler_id)) {
    throw new Error(`Unknown effect handler: ${effect?.operation?.handler_id}`);
  }
  playerFor(state, controllerId);
  if (effect.timing?.length && !effect.timing.includes(state.phase)) {
    throw new Error("Effect cannot be activated in this phase.");
  }
  if (effect.once_per === "turn" &&
      state.usedEffectsThisTurn.includes(`${controllerId}:${effect.id}`)) {
    throw new Error("Once-per-turn effect already used.");
  }

  const activationContext = {
    state,
    controllerId,
    sourceCardId: sourceCardId ?? null,
    targets: clone(targets),
    parameters: clone(effect.operation.parameters ?? {}),
  };
  const activationCheckResult = registry.checkActivation?.(effect.operation.handler_id, activationContext);
  if (activationCheckResult === false || activationCheckResult?.ok === false) {
    throw new Error(activationCheckResult?.reason ?? "Effect activation conditions are not met.");
  }

  const activationCostResult = registry.payActivationCost(effect.operation.handler_id, {
    state,
    controllerId,
    sourceCardId: sourceCardId ?? null,
    targets: clone(targets),
    parameters: clone(effect.operation.parameters ?? {}),
  });

  const link = {
    effectId: effect.id,
    controllerId,
    sourceCardId: sourceCardId ?? null,
    targets: clone(targets),
    handlerId: effect.operation.handler_id,
    parameters: clone(effect.operation.parameters ?? {}),
  };
  state.chain.push(link);
  if (effect.once_per === "turn") {
    state.usedEffectsThisTurn.push(`${controllerId}:${effect.id}`);
  }
  state.eventLog.push({ type: "EFFECT_ACTIVATED", effectId: effect.id, controllerId, activationCostResult: clone(activationCostResult ?? null) });
  return clone(link);
}

/**
 * Prototype chain resolution: links resolve last-in, first-out.
 * Full TCG chain rules, activation negation, priority, costs, target
 * revalidation, simultaneous events, and mandatory triggers are not yet
 * implemented here.
 */
export function resolveChain(state, registry) {
  const results = [];
  while (state.chain.length) {
    const link = state.chain.pop();
    const handler = registry.get(link.handlerId);
    if (!handler) throw new Error(`Missing handler: ${link.handlerId}`);
    const negated = link.sourceCardId && state.effectNegations.some((entry) => entry.cardId === link.sourceCardId && entry.expiresAtTurn >= state.turnNumber);
    if (negated) {
      state.eventLog.push({ type: "EFFECT_NEGATED", effectId: link.effectId, sourceCardId: link.sourceCardId });
      results.push({ effectId: link.effectId, negated: true });
      continue;
    }
    const result = handler({
      state,
      controllerId: link.controllerId,
      sourceCardId: link.sourceCardId,
      targets: clone(link.targets),
      parameters: clone(link.parameters),
    });
    state.eventLog.push({
      type: "EFFECT_RESOLVED",
      effectId: link.effectId,
      controllerId: link.controllerId,
      result: clone(result ?? null),
    });
    results.push({ effectId: link.effectId, result: clone(result ?? null) });
  }
  return results;
}

export function advanceTurn(state, nextPlayerId) {
  playerFor(state, nextPlayerId);
  if (state.chain.length) throw new Error("Cannot change turn while a chain is open.");
  state.turnPlayerId = nextPlayerId;
  state.turnNumber += 1;
  state.phase = "DRAW";
  state.usedEffectsThisTurn = [];
  state.effectNegations = state.effectNegations.filter((entry) => entry.expiresAtTurn > state.turnNumber);
  state.normalSummonUsedByPlayer[nextPlayerId] = false;
  state.eventLog.push({ type: "TURN_STARTED", playerId: nextPlayerId, turnNumber: state.turnNumber });
}
