/**
 * Serializes renderer commands into a small, versioned Unity transport format.
 * This adapter is presentation-only: it never reads or mutates duel state.
 */

const SUPPORTED_ACTIONS = new Set([
  "idle", "walk", "turn", "summon", "attack",
  "damage_reaction", "victory", "defeat", "destruction", "despawn"
]);

export function createUnityCommandAdapter({ startSequence = 1 } = {}) {
  if (!Number.isSafeInteger(startSequence) || startSequence < 1) {
    throw new Error("startSequence must be a positive safe integer.");
  }

  let nextSequence = startSequence;

  function encodeCommand(command) {
    if (!command || typeof command !== "object") {
      throw new Error("A presentation command is required.");
    }
    if (typeof command.monsterId !== "string" || !command.monsterId.trim()) {
      throw new Error("command.monsterId is required.");
    }
    if (!SUPPORTED_ACTIONS.has(command.action)) {
      throw new Error(`Unsupported presentation action: ${command.action}`);
    }

    const actorId = command.actorId ?? command.monsterId;
    if (typeof actorId !== "string" || !actorId.trim()) {
      throw new Error("command.actorId must be a non-empty string when provided.");
    }

    const envelope = {
      protocol: "yugioh-unity",
      protocolVersion: 1,
      sequence: nextSequence++,
      kind: "monster_command",
      monsterId: command.monsterId,
      actorId,
      action: command.action,
      animation: command.animation ?? null,
      vfxProfile: command.vfxProfile ?? null,
      audioProfile: command.audioProfile ?? null,
      payload: command.payload ?? {}
    };
    return envelope;
  }

  return {
    encodeCommand,
    encodeBatch(commands) {
      if (!Array.isArray(commands)) throw new Error("commands must be an array.");
      return commands.map(encodeCommand);
    },
    serializeBatch(commands) {
      return this.encodeBatch(commands).map((entry) => JSON.stringify(entry)).join("\n");
    }
  };
}
