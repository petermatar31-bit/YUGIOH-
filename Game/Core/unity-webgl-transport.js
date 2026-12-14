/**
 * Browser-to-Unity WebGL transport.
 *
 * Use this when the duel UI and Unity WebGL build run in the same browser page.
 * The host page must pass its actual Unity instance (the object returned by
 * createUnityInstance) to this transport. This is not a bridge to a separate
 * native Unity app or to an unrelated browser tab.
 */
export function createUnityWebGLTransport({
  getUnityInstance,
  receiverObjectName = "Presentation Command Receiver",
  receiverMethodName = "ReceiveJsonFromWebGL"
}) {
  if (typeof getUnityInstance !== "function") {
    throw new Error("getUnityInstance must return the active Unity WebGL instance.");
  }
  if (!receiverObjectName.trim() || !receiverMethodName.trim()) {
    throw new Error("Unity receiver object and method names are required.");
  }

  return {
    sendJson(serializedEnvelope) {
      if (typeof serializedEnvelope !== "string" || !serializedEnvelope.trim()) {
        throw new Error("A serialized JSON envelope is required.");
      }

      const instance = getUnityInstance();
      if (!instance || typeof instance.SendMessage !== "function") {
        throw new Error("Unity WebGL is not ready or SendMessage is unavailable.");
      }

      // Unity SendMessage delivers a string to a public method on the named
      // GameObject. It does not provide a gameplay or animation acknowledgement.
      instance.SendMessage(
        receiverObjectName,
        receiverMethodName,
        serializedEnvelope
      );
    }
  };
}
