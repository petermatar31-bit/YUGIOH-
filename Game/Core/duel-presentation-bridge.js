import { createMonsterActor } from "./monster-presentation.js";

/**
 * Converts rules-engine events into renderer-ready monster presentation
 * commands. The bridge never changes duel state or decides rules legality.
 *
 * cardCatalog maps duel card IDs to monster presentation profile IDs.
 */
export function createDuelPresentationBridge({ registry, cardCatalog }) {
  const actors = new Map();

  function actorForCard(cardId) {
    const monsterId = cardCatalog[cardId];
    if (!monsterId) return null;
    if (!actors.has(cardId)) {
      actors.set(cardId, createMonsterActor(monsterId, registry));
    }
    return actors.get(cardId);
  }

  function emit(cardId, action, payload = {}) {
    const actor = actorForCard(cardId);
    return actor ? { ...actor.command(action, payload), actorId: cardId } : null;
  }

  return {
    handleEvent(event) {
      if (!event || typeof event.type !== "string") return [];
      const commands = [];

      if (event.type === "MONSTER_SUMMONED" &&
          !["SET_MONSTER", "TRIBUTE_SET"].includes(event.summonType)) {
        const command = emit(event.cardId, "summon", {
          summonType: event.summonType,
          zone: event.zone,
          playerId: event.playerId
        });
        if (command) commands.push(command);
      }

      if (event.type === "MONSTER_TURNED" && event.cardId) {
        const command = emit(event.cardId, "turn", {
          playerId: event.playerId,
          facing: event.facing ?? null,
          reason: event.reason ?? "authoritative_orientation_change"
        });
        if (command) commands.push(command);
      }

      if (event.type === "MONSTER_MOVED" && event.cardId) {
        const command = emit(event.cardId, "walk", {
          zone: event.zone,
          playerId: event.playerId,
          movementReason: event.reason ?? "authoritative_zone_change"
        });
        if (command) commands.push(command);
      }

      if (event.type === "MONSTER_REMOVED" && event.cardId) {
        const command = emit(event.cardId, "despawn", {
          reason: event.reason ?? "authoritative_removal"
        });
        if (command) commands.push(command);
        actors.delete(event.cardId);
      }

      if (event.type === "ATTACK_DECLARED") {
        const command = emit(event.attackerCardId, "attack", {
          targetCardId: event.targetCardId,
          attackerControllerId: event.attackerControllerId
        });
        if (command) commands.push(command);
      }

      if (event.eventType === "BATTLE_RESOLVED" || event.type === "BATTLE_RESOLVED") {
        const destroyedIds = [
          ...(event.destroyedCardId ? [event.destroyedCardId] : []),
          ...(event.destroyedCardIds ?? [])
        ];
        for (const cardId of destroyedIds) {
          const command = emit(cardId, "destruction", {
            battleResult: event.type,
            result: event
          });
          if (command) commands.push(command);
        }

        // Survivors may play a reaction only when the authoritative battle
        // result identifies them. Missing IDs are intentionally ignored.
        if (event.type === "ATTACKER_DESTROYED" && event.targetCardId) {
          const command = emit(event.targetCardId, "damage_reaction", {
            battleResult: event.type,
            opponentCardId: event.attackerCardId ?? null
          });
          if (command) commands.push(command);
        }

        if (event.type === "DEFENSE_POSITION_SURVIVED" && event.targetCardId) {
          const command = emit(event.targetCardId, "damage_reaction", {
            battleResult: event.type,
            opponentCardId: event.attackerCardId ?? null
          });
          if (command) commands.push(command);
        }
      }

      return commands;
    }
  };
}
