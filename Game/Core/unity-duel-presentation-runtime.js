import { createMonsterPresentationRegistry } from "./monster-presentation.js";
import { createDuelPresentationBridge } from "./duel-presentation-bridge.js";
import { createUnityCommandAdapter } from "./unity-command-adapter.js";
import { createUnityPresentationSender } from "./unity-presentation-sender.js";
import { createUnityWebGLTransport } from "./unity-webgl-transport.js";
import { createUnityDuelEventPipeline } from "./unity-duel-event-pipeline.js";

/**
 * Creates the browser-side presentation runtime for a Unity WebGL page.
 * Call handleEvent only with events emitted by the authoritative duel core.
 */
export function createUnityDuelPresentationRuntime({
  getUnityInstance,
  cardCatalog,
  profiles,
  receiverObjectName = "Presentation Command Receiver",
  receiverMethodName = "ReceiveJsonFromWebGL",
  startSequence = 1
}) {
  if (!cardCatalog || typeof cardCatalog !== "object") {
    throw new Error("cardCatalog must map duel card IDs to presentation profile IDs.");
  }
  if (!Array.isArray(profiles) || profiles.length === 0) {
    throw new Error("At least one monster presentation profile is required.");
  }

  const registry = createMonsterPresentationRegistry();
  for (const profile of profiles) registry.register(profile);

  const presentationBridge = createDuelPresentationBridge({ registry, cardCatalog });
  const adapter = createUnityCommandAdapter({ startSequence });
  const transport = createUnityWebGLTransport({
    getUnityInstance,
    receiverObjectName,
    receiverMethodName
  });
  const sender = createUnityPresentationSender({
    adapter,
    sendJson: (serialized) => transport.sendJson(serialized)
  });
  const pipeline = createUnityDuelEventPipeline({ presentationBridge, sender });

  return {
    handleEvent: (event) => pipeline.handleEvent(event)
  };
}
