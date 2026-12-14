/**
 * Routes already-authorized duel presentation events to the Unity sender.
 * The caller must invoke this only after the rules core has produced an event.
 */
export function createUnityDuelEventPipeline({ presentationBridge, sender }) {
  if (!presentationBridge || typeof presentationBridge.handleEvent !== "function") {
    throw new Error("A duel presentation bridge is required.");
  }
  if (!sender || typeof sender.sendBatch !== "function") {
    throw new Error("A Unity presentation sender is required.");
  }

  return {
    async handleEvent(event) {
      const commands = presentationBridge.handleEvent(event);
      if (!Array.isArray(commands)) {
        throw new Error("Presentation bridge must return a command array.");
      }
      if (commands.length === 0) {
        return { commands: [], deliveries: [] };
      }
      const deliveries = await sender.sendBatch(commands);
      return { commands, deliveries };
    }
  };
}
