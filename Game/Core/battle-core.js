/**
 * Simplified battle-phase prototype operating on the current duel state shape.
 * Not a complete official TCG battle/ruling implementation.
 */

function getPlayer(state, id) {
  const player = state.players.find((entry) => entry.id === id);
  if (!player) throw new Error(`Unknown player: ${id}`);
  return player;
}

function getMonster(player, cardId) {
  const card = player.field.find((entry) => entry.id === cardId);
  if (!card || !["monster"].includes(card.card_type ?? card.type)) {
    throw new Error("Card is not a monster on the field.");
  }
  return card;
}

function attackOf(card) {
  const value = card.currentAtk ?? card.attack ?? card.atk;
  if (!Number.isInteger(value) || value < 0) throw new Error("Monster has invalid ATK.");
  return value;
}

function defenseOf(card) {
  const value = card.currentDef ?? card.defense ?? card.def;
  if (!Number.isInteger(value) || value < 0) throw new Error("Monster has invalid DEF.");
  return value;
}

function moveToGraveyard(owner, card) {
  owner.field = owner.field.filter((entry) => entry.id !== card.id);
  owner.graveyard.push(card);
}

export function declareAttack(state, {
  attackerControllerId,
  attackerCardId,
  targetCardId = null,
}) {
  if (state.phase !== "BATTLE") throw new Error("Attacks can only be declared in the Battle Phase.");
  if (state.turnPlayerId !== attackerControllerId) throw new Error("Only the turn player can declare an attack.");
  if (state.chain.length) throw new Error("Cannot declare an attack while a chain is open.");

  const attackerOwner = getPlayer(state, attackerControllerId);
  const attacker = getMonster(attackerOwner, attackerCardId);
  if ((attacker.position ?? "attack") !== "attack") throw new Error("A Defense Position monster cannot attack.");
  if (attacker.hasAttackedThisTurn) throw new Error("This monster has already attacked this turn.");

  const opponent = state.players.find((player) => player.id !== attackerControllerId);
  if (!opponent) throw new Error("Opponent not found.");
  let target = null;

  if (targetCardId !== null) {
    target = getMonster(opponent, targetCardId);
  } else if (opponent.field.some((card) => (card.card_type ?? card.type) === "monster")) {
    throw new Error("Choose an opposing monster while one is on the field.");
  }

  attacker.hasAttackedThisTurn = true;
  const attack = {
    attackerControllerId,
    attackerCardId,
    targetCardId,
    attackerAtkAtDeclaration: attackOf(attacker),
    targetPositionAtDeclaration: target?.position ?? null,
    targetAtkAtDeclaration: target ? attackOf(target) : null,
    targetDefAtDeclaration: target ? defenseOf(target) : null,
  };
  state.eventLog.push({ type: "ATTACK_DECLARED", ...attack });
  return attack;
}

export function resolveBattle(state, attack) {
  if (attack?.cancelled) throw new Error("This attack was cancelled and cannot resolve.");
  if (state.phase !== "BATTLE") throw new Error("Battle can only resolve in the Battle Phase.");
  const attackerOwner = getPlayer(state, attack.attackerControllerId);
  const opponent = state.players.find((player) => player.id !== attack.attackerControllerId);
  if (!opponent) throw new Error("Opponent not found.");
  const attacker = getMonster(attackerOwner, attack.attackerCardId);

  if (attack.targetCardId === null) {
    if (opponent.field.some((card) => (card.card_type ?? card.type) === "monster")) {
      throw new Error("Direct attack is no longer legal because an opposing monster is present.");
    }
    const damage = attackOf(attacker);
    opponent.lifePoints = Math.max(0, opponent.lifePoints - damage);
    const result = {
      type: "DIRECT_ATTACK",
      damage,
      damagedPlayerId: opponent.id,
      attackerCardId: attacker.id,
      targetCardId: null
    };
    state.eventLog.push({ eventType: "BATTLE_RESOLVED", ...result });
    return result;
  }

  const target = getMonster(opponent, attack.targetCardId);
  const attackerAtk = attackOf(attacker);
  const targetPosition = target.position ?? "attack";
  let result;

  if (targetPosition === "attack") {
    const targetAtk = attackOf(target);
    if (attackerAtk > targetAtk) {
      const damage = attackerAtk - targetAtk;
      opponent.lifePoints = Math.max(0, opponent.lifePoints - damage);
      moveToGraveyard(opponent, target);
      result = { type: "ATTACK_POSITION_DESTROYED", destroyedCardId: target.id, damage, damagedPlayerId: opponent.id };
    } else if (attackerAtk < targetAtk) {
      const damage = targetAtk - attackerAtk;
      attackerOwner.lifePoints = Math.max(0, attackerOwner.lifePoints - damage);
      moveToGraveyard(attackerOwner, attacker);
      result = { type: "ATTACKER_DESTROYED", destroyedCardId: attacker.id, damage, damagedPlayerId: attackerOwner.id };
    } else {
      moveToGraveyard(attackerOwner, attacker);
      moveToGraveyard(opponent, target);
      result = { type: "BOTH_DESTROYED", destroyedCardIds: [attacker.id, target.id], damage: 0 };
    }
  } else if (targetPosition === "defense") {
    const targetDef = defenseOf(target);
    if (attackerAtk > targetDef) {
      moveToGraveyard(opponent, target);
      result = { type: "DEFENSE_POSITION_DESTROYED", destroyedCardId: target.id, damage: 0 };
    } else if (attackerAtk < targetDef) {
      const damage = targetDef - attackerAtk;
      attackerOwner.lifePoints = Math.max(0, attackerOwner.lifePoints - damage);
      result = { type: "DEFENSE_POSITION_SURVIVED", damage, damagedPlayerId: attackerOwner.id };
    } else {
      result = { type: "DEFENSE_POSITION_TIE", damage: 0 };
    }
  } else {
    throw new Error("Unknown battle position.");
  }

  result = {
    ...result,
    attackerCardId: attacker.id,
    targetCardId: target.id
  };
  state.eventLog.push({ eventType: "BATTLE_RESOLVED", ...result });
  return result;
}

export function resetBattleFlags(state) {
  for (const player of state.players) {
    for (const card of player.field) {
      if ((card.card_type ?? card.type) === "monster") card.hasAttackedThisTurn = false;
    }
  }
}
