/**
 * Connects presentation commands to an injected transport function.
 *
 * The transport receives one serialized protocol-v1 JSON envelope per call.
 * This module deliberately does not choose WebSocket, HTTP, or a Unity runtime:
 * the host application must supply a transport that can actually reach Unity.
 */
export function createUnityPresentationSender({ adapter, sendJson }) {
  if (!adapter || typeof adapter.encodeCommand !== "function") {
    throw new Error("A Unity command adapter is required.");
  }
  if (typeof sendJson !== "function") {
    throw new Error("sendJson must be a function supplied by the host.");
  }

  let sending = Promise.resolve();

  function sendCommand(command) {
    // Preserve ordering even if the host transport is asynchronous.
    const envelope = adapter.encodeCommand(command);
    const serialized = JSON.stringify(envelope);
    const operation = sending.then(() => sendJson(serialized, envelope));
    sending = operation.catch(() => undefined);
    return operation.then(() => ({
      acceptedByTransport: true,
      sequence: envelope.sequence
    }));
  }

  function sendBatch(commands) {
    if (!Array.isArray(commands)) {
      return Promise.reject(new Error("commands must be an array."));
    }
    return commands.reduce(
      (chain, command) => chain.then((results) =>
        sendCommand(command).then((result) => [...results, result])),
      Promise.resolve([])
    );
  }

  return { sendCommand, sendBatch };
}
