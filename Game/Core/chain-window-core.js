/**
 * Chain response-window prototype.
 * Implements alternating response priority, basic Spell Speed checks,
 * two consecutive passes, and LIFO resolution. This is not a complete
 * official TCG timing/trigger/activation-legality engine.
 */
const clone = (value) => JSON.parse(JSON.stringify(value));

export function createChainWindow(state, firstLink, { responsePlayerId } = {}) {
  if (!state || !Array.isArray(state.players) || state.players.length !== 2) {
    throw new Error("A chain window requires a two-player duel state.");
  }
  if (state.chainWindow?.status === "open") throw new Error("A chain window is already open.");
  if (state.chain?.length) throw new Error("Resolve or close the existing chain before opening another.");
  const controllerId = firstLink?.controllerId;
  const opponentId = state.players.find((p) => p.id !== controllerId)?.id;
  if (!state.players.some((p) => p.id === controllerId) || !opponentId) {
    throw new Error("The first chain link must have a valid controller.");
  }
  const responder = responsePlayerId ?? opponentId;
  if (responder !== opponentId) throw new Error("The opponent of the activating player receives the first response window.");
  const link = normalizeLink(firstLink);
  state.chain = [link];
  state.chainWindow = { status: "open", priorityPlayerId: responder, consecutivePasses: 0, lastControllerId: controllerId };
  state.eventLog?.push({ type: "CHAIN_WINDOW_OPENED", firstControllerId: controllerId, responsePlayerId: responder });
  return snapshot(state);
}

function normalizeLink(link) {
  const speed = link?.spellSpeed ?? 1;
  if (![1, 2, 3].includes(speed)) throw new Error("Spell Speed must be 1, 2, or 3.");
  if (!link?.controllerId || !link?.effectId) throw new Error("A chain link needs controllerId and effectId.");
  return { ...clone(link), spellSpeed: speed };
}

export function canRespondToChain(state, candidate) {
  const window = state?.chainWindow;
  if (window?.status !== "open" || !state.chain?.length) return false;
  if (candidate?.controllerId !== window.priorityPlayerId) return false;
  let link;
  try { link = normalizeLink(candidate); } catch { return false; }
  const previousSpeed = state.chain[state.chain.length - 1].spellSpeed;
  if (link.spellSpeed === 1) return false;
  if (link.spellSpeed === 2) return previousSpeed <= 2;
  return link.spellSpeed === 3 && previousSpeed <= 3;
}

export function addChainResponse(state, candidate) {
  if (state?.chainWindow?.status !== "open") throw new Error("No open response window.");
  if (!canRespondToChain(state, candidate)) throw new Error("This effect cannot respond to the current chain link.");
  const link = normalizeLink(candidate);
  state.chain.push(link);
  state.chainWindow.lastControllerId = link.controllerId;
  state.chainWindow.priorityPlayerId = state.players.find((p) => p.id !== link.controllerId).id;
  state.chainWindow.consecutivePasses = 0;
  state.eventLog?.push({ type: "CHAIN_LINK_ADDED", effectId: link.effectId, controllerId: link.controllerId, spellSpeed: link.spellSpeed });
  return snapshot(state);
}

export function passChainPriority(state, playerId) {
  const window = state?.chainWindow;
  if (window?.status !== "open") throw new Error("No open chain response window.");
  if (window.priorityPlayerId !== playerId) throw new Error("Only the player holding response priority can pass.");
  window.consecutivePasses += 1;
  if (window.consecutivePasses >= 2) {
    window.status = "ready_to_resolve";
    window.priorityPlayerId = null;
    state.eventLog?.push({ type: "CHAIN_READY_TO_RESOLVE", linkCount: state.chain.length });
  } else {
    window.priorityPlayerId = state.players.find((p) => p.id !== playerId).id;
  }
  return snapshot(state);
}

export function resolveChainWindow(state, registry) {
  const window = state?.chainWindow;
  if (window?.status !== "ready_to_resolve") throw new Error("Both players must pass before the chain resolves.");
  const results = [];
  while (state.chain.length) {
    const link = state.chain.pop();
    const handler = registry?.get?.(link.handlerId);
    if (!handler) throw new Error("Missing effect handler: " + link.handlerId);
    const result = handler({ state, controllerId: link.controllerId, sourceCardId: link.sourceCardId ?? null, targets: clone(link.targets ?? []), parameters: clone(link.parameters ?? {}) });
    state.eventLog?.push({ type: "EFFECT_RESOLVED", effectId: link.effectId, controllerId: link.controllerId, result: clone(result ?? null) });
    results.push({ effectId: link.effectId, controllerId: link.controllerId, result: clone(result ?? null) });
  }
  state.chainWindow.status = "resolved";
  state.chainWindow.priorityPlayerId = null;
  state.eventLog?.push({ type: "CHAIN_RESOLVED", linkCount: results.length });
  return results;
}

function snapshot(state) {
  return { chain: clone(state.chain), chainWindow: clone(state.chainWindow) };
}
