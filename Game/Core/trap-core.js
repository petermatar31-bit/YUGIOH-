/**
 * Prototype Trap response for an already-declared attack.
 * This is a generic sandbox rule, not an official card-specific ruling.
 */
export function activateTrapAgainstAttack(state, { defenderId, trapCardId, attack }) {
  if (state.phase !== "BATTLE") throw new Error("A Trap response to an attack is only available in the Battle Phase.");
  if (state.chain?.length) throw new Error("Cannot respond while another chain is open.");
  const defender = state.players.find((player) => player.id === defenderId);
  if (!defender) throw new Error("Unknown defending player.");
  const attackerId = attack?.attackerControllerId;
  if (!attackerId || attackerId === defenderId || state.turnPlayerId !== attackerId) {
    throw new Error("Only the non-turn player can respond to this attack.");
  }
  if (attack.cancelled) throw new Error("This attack has already been cancelled.");
  if (state.eventLog.some((event) =>
    (event.type === "BATTLE_RESOLVED" || event.eventType === "BATTLE_RESOLVED") &&
    event.attackerCardId === attack.attackerCardId
  )) throw new Error("This attack has already resolved.");
  const declared = state.eventLog.some((event) =>
    event.type === "ATTACK_DECLARED" &&
    event.attackerControllerId === attackerId &&
    event.attackerCardId === attack.attackerCardId
  );
  if (!declared) throw new Error("No matching declared attack was found.");
  const trap = defender.field.find((card) => card.id === trapCardId);
  if (!trap || (trap.card_type ?? trap.type) !== "trap" || trap.position !== "set" || trap.face_up !== false) {
    throw new Error("Choose one of your face-down Set Trap Cards.");
  }
  defender.field = defender.field.filter((card) => card.id !== trapCardId);
  defender.graveyard.push({ ...trap, position: "face_up", face_up: true });
  attack.cancelled = true;
  state.eventLog.push({
    type: "TRAP_RESPONSE",
    defenderId,
    trapCardId,
    attackerCardId: attack.attackerCardId,
    result: "ATTACK_CANCELLED"
  });
  return { cancelled: true, trapCardId, attackerCardId: attack.attackerCardId };
}
