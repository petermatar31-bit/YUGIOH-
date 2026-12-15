/**
 * Dark Magician strategy effects for the modular duel core.
 *
 * This first port implements Soul Servant's Graveyard draw effect.
 * It intentionally uses the engine's card-object zones and does not
 * attempt to replace the existing browser playtest or presentation layer.
 */

function playerFor(state, playerId) {
  const player = state.players.find((entry) => entry.id === playerId);
  if (!player) throw new Error(`Unknown player: ${playerId}`);
  return player;
}

function isQualifyingName(name) {
  return name === "Dark Magician" ||
    name === "Dark Magician Girl" ||
    (typeof name === "string" && name.includes("Palladium"));
}

function isFaceUpFieldCard(card) {
  return card && card.faceDown !== true && card.face_down !== true;
}

/**
 * Counts distinct qualifying monster names across both players' fields
 * and Graveyards. Face-down field cards are excluded because their
 * identities are not public information.
 */
export function countSoulServantNames(state) {
  const names = new Set();

  for (const player of state.players) {
    for (const card of player.field) {
      if (
        isFaceUpFieldCard(card) &&
        (card.type === "monster" || card.card_type === "monster") &&
        isQualifyingName(card.name)
      ) {
        names.add(card.name);
      }
    }

    for (const card of player.graveyard) {
      if (
        (card.type === "monster" || card.card_type === "monster") &&
        isQualifyingName(card.name)
      ) {
        names.add(card.name);
      }
    }
  }

  return names;
}

/**
 * Adds the Soul Servant GY handler to an existing effect registry.
 *
 * Expected effect definition:
 * {
 *   id: "soul_servant_gy",
 *   category: "ignition",
 *   timing: ["MAIN1", "MAIN2"],
 *   once_per: "turn",
 *   operation: {
 *     handler_id: "soul_servant_gy_draw",
 *     parameters: {}
 *   }
 * }
 *
 * The standard activateEffect() function handles timing and the
 * once-per-turn activation flag. The handler rechecks the source card
 * and deck capacity when the chain resolves.
 */
export function registerDarkMagicianEffects(registry) {
  if (!registry || typeof registry.register !== "function") {
    throw new Error("A valid effect registry is required.");
  }

  registry.register("soul_servant_gy_draw", ({ state, controllerId, sourceCardId }) => {
    if (!sourceCardId) throw new Error("Soul Servant sourceCardId is required.");

    const controller = playerFor(state, controllerId);
    const sourceIndex = controller.graveyard.findIndex((card) => card.id === sourceCardId);
    if (sourceIndex < 0) {
      throw new Error("Soul Servant must still be in its controller's Graveyard.");
    }

    const drawCount = countSoulServantNames(state).size;
    if (drawCount < 1) {
      throw new Error("Soul Servant cannot resolve: no qualifying monster names are present.");
    }
    if (controller.deck.length < drawCount) {
      throw new Error("Soul Servant cannot resolve: not enough cards remain in the Deck.");
    }

    const [soulServant] = controller.graveyard.splice(sourceIndex, 1);
    controller.banished.push(soulServant);
    const drawn = controller.deck.splice(0, drawCount);
    controller.hand.push(...drawn);

    return {
      banishedCardId: soulServant.id,
      drawnCardIds: drawn.map((card) => card.id),
      drawCount,
    };
  });

  return registry;
}
