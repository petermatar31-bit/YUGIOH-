/**
 * Card-effect catalogue and audited handler registry.
 *
 * Card data is declarative only. Never execute JavaScript from card records.
 * This module tracks effect coverage; it does not claim to implement TCG timing
 * or rulings by itself. Rules code must supply trusted handlers.
 */

const VALID_STATUS = new Set(["placeholder", "specified", "implemented", "tested", "verified"]);
const VALID_ONCE_PER = new Set(["none", "turn", "duel", "copy", "custom"]);

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function assertEffectDefinition(definition) {
  if (!definition || typeof definition !== "object" || Array.isArray(definition)) {
    throw new TypeError("Effect definition must be an object.");
  }
  if (typeof definition.id !== "string" || !definition.id.trim()) {
    throw new Error("Effect definition requires a non-empty id.");
  }
  if (!definition.operation || typeof definition.operation.handler_id !== "string" ||
      !definition.operation.handler_id.trim()) {
    throw new Error("Effect definition requires operation.handler_id.");
  }
  if (!VALID_STATUS.has(definition.implementation_status)) {
    throw new Error("Unknown effect implementation status.");
  }
  if (definition.once_per != null && !VALID_ONCE_PER.has(definition.once_per)) {
    throw new Error("Unknown once_per policy.");
  }
  if (definition.timing != null && (!Array.isArray(definition.timing) ||
      definition.timing.some((phase) => typeof phase !== "string"))) {
    throw new Error("Effect timing must be an array of phase identifiers.");
  }
  if (definition.operation.parameters != null &&
      (typeof definition.operation.parameters !== "object" ||
       Array.isArray(definition.operation.parameters))) {
    throw new Error("Effect parameters must be a plain data object.");
  }
  return definition;
}

export function createCardEffectRegistry() {
  const definitions = new Map();
  const handlers = new Map();

  return {
    registerHandler(handlerId, handler) {
      if (typeof handlerId !== "string" || !handlerId.trim() || typeof handler !== "function") {
        throw new TypeError("A handler ID and trusted function are required.");
      }
      if (handlers.has(handlerId)) throw new Error(`Handler already registered: ${handlerId}`);
      handlers.set(handlerId, handler);
    },

    registerEffect(cardId, definition) {
      if (typeof cardId !== "string" || !cardId.trim()) throw new Error("A card ID is required.");
      assertEffectDefinition(definition);
      const key = `${cardId}::${definition.id}`;
      if (definitions.has(key)) throw new Error(`Effect already registered: ${key}`);
      definitions.set(key, { cardId, definition: clone(definition) });
      return key;
    },

    getEffects(cardId) {
      return [...definitions.values()]
        .filter((entry) => entry.cardId === cardId)
        .map((entry) => clone(entry.definition));
    },

    getEffect(cardId, effectId) {
      const entry = definitions.get(`${cardId}::${effectId}`);
      return entry ? clone(entry.definition) : null;
    },

    getCoverage(cardId) {
      const effects = this.getEffects(cardId);
      const counts = { placeholder: 0, specified: 0, implemented: 0, tested: 0, verified: 0 };
      for (const effect of effects) counts[effect.implementation_status] += 1;
      return {
        cardId,
        effectCount: effects.length,
        counts,
        playableEffectCount: effects.filter((effect) =>
          ["tested", "verified"].includes(effect.implementation_status) &&
          handlers.has(effect.operation.handler_id)
        ).length,
        missingHandlerCount: effects.filter((effect) => !handlers.has(effect.operation.handler_id)).length,
      };
    },

    canExecute(cardId, effectId, context = {}) {
      const definition = this.getEffect(cardId, effectId);
      if (!definition) return { ok: false, reason: "effect_not_registered" };
      if (!handlers.has(definition.operation.handler_id)) {
        return { ok: false, reason: "handler_not_registered" };
      }
      if (!["tested", "verified"].includes(definition.implementation_status)) {
        return { ok: false, reason: "effect_not_tested" };
      }
      if (definition.timing?.length && !definition.timing.includes(context.phase)) {
        return { ok: false, reason: "wrong_timing" };
      }
      return { ok: true, handler: handlers.get(definition.operation.handler_id), definition };
    },

    execute(cardId, effectId, context = {}) {
      const check = this.canExecute(cardId, effectId, context);
      if (!check.ok) throw new Error(`Effect cannot execute: ${check.reason}`);
      return check.handler({
        ...context,
        effect: clone(check.definition),
        parameters: clone(check.definition.operation.parameters ?? {}),
      });
    },
  };
}

/**
 * Produce a normalized catalogue record from a third-party card-data response.
 * Rules text and artwork are intentionally not copied into the local record.
 */
export function normalizeCardMetadata(record) {
  if (!record || typeof record !== "object" || record.id == null ||
      String(record.id).trim() === "" || typeof record.name !== "string" ||
      !record.name.trim()) {
    throw new Error("Card record requires an ID and name.");
  }

  const type = String(record.type ?? "");
  const frameType = String(record.frameType ?? record.frame_type ?? "");
  const isXyz = /xyz/i.test(frameType);
  const isLink = /link/i.test(frameType);
  const isPendulum = /pendulum/i.test(frameType);
  const linkMarkers = Array.isArray(record.linkmarkers)
    ? record.linkmarkers.filter((marker) => typeof marker === "string").map(String)
    : [];

  return {
    id: String(record.id),
    name: record.name.trim(),
    cardType: type,
    cardCategory: /^spell/i.test(type) ? "spell" : /^trap/i.test(type) ? "trap" :
      /monster/i.test(type) ? "monster" : "unknown",
    frameType,
    race: String(record.race ?? ""),
    attribute: record.attribute ? String(record.attribute) : null,
    level: Number.isInteger(record.level) ? record.level : null,
    rank: isXyz && Number.isInteger(record.level) ? record.level : null,
    linkRating: isLink && Number.isInteger(record.linkval) ? record.linkval : null,
    linkMarkers,
    pendulumScale: isPendulum && Number.isInteger(record.scale) ? record.scale : null,
    isPendulum,
    isExtraDeckMonster: /fusion|synchro|xyz|link/i.test(frameType),
    attack: Number.isInteger(record.atk) ? record.atk : null,
    defense: Number.isInteger(record.def) ? record.def : null,
    archetype: record.archetype ? String(record.archetype) : null,
    effectImplementation: "not_implemented",
    source: "external_card_catalogue",
  };
}
