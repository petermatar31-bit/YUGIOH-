import test from "node:test";
import assert from "node:assert/strict";
import { createUnityCommandAdapter } from "./unity-command-adapter.js";
import { createUnityPresentationSender } from "./unity-presentation-sender.js";

test("sends a serialized envelope through the host-provided transport", async () => {
  const sent = [];
  const sender = createUnityPresentationSender({
    adapter: createUnityCommandAdapter(),
    sendJson: async (json) => sent.push(JSON.parse(json))
  });

  const result = await sender.sendCommand({
    monsterId: "dark-magician-placeholder",
    action: "summon"
  });

  assert.deepEqual(result, { acceptedByTransport: true, sequence: 1 });
  assert.equal(sent[0].protocol, "yugioh-unity");
  assert.equal(sent[0].action, "summon");
});

test("serializes asynchronous sends in sequence order", async () => {
  const sent = [];
  const sender = createUnityPresentationSender({
    adapter: createUnityCommandAdapter(),
    sendJson: async (json) => {
      await Promise.resolve();
      sent.push(JSON.parse(json).sequence);
    }
  });

  await Promise.all([
    sender.sendCommand({ monsterId: "m1", action: "walk" }),
    sender.sendCommand({ monsterId: "m1", action: "attack" })
  ]);
  assert.deepEqual(sent, [1, 2]);
});

test("reports transport errors to the caller", async () => {
  const sender = createUnityPresentationSender({
    adapter: createUnityCommandAdapter(),
    sendJson: async () => { throw new Error("offline"); }
  });

  await assert.rejects(
    sender.sendCommand({ monsterId: "m1", action: "idle" }),
    /offline/
  );
});

test("requires an adapter and a host transport", () => {
  assert.throws(() => createUnityPresentationSender({}), /adapter/);
  assert.throws(() => createUnityPresentationSender({
    adapter: createUnityCommandAdapter()
  }), /sendJson/);
});
