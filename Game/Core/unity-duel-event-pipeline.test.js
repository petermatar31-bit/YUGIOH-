import test from "node:test";
import assert from "node:assert/strict";
import { createUnityDuelEventPipeline } from "./unity-duel-event-pipeline.js";

test("routes bridge commands to the sender", async () => {
  const event = { type: "MONSTER_SUMMONED", cardId: "card-1" };
  const pipeline = createUnityDuelEventPipeline({
    presentationBridge: { handleEvent: (received) => {
      assert.equal(received, event);
      return [{ monsterId: "dark-magician-placeholder", action: "summon" }];
    } },
    sender: { sendBatch: async (commands) => commands.map((_, i) => ({
      acceptedByTransport: true, sequence: i + 1
    })) }
  });

  const result = await pipeline.handleEvent(event);
  assert.equal(result.commands[0].action, "summon");
  assert.deepEqual(result.deliveries, [{ acceptedByTransport: true, sequence: 1 }]);
});

test("does not send when the presentation bridge has no commands", async () => {
  let sent = false;
  const pipeline = createUnityDuelEventPipeline({
    presentationBridge: { handleEvent: () => [] },
    sender: { sendBatch: async () => { sent = true; return []; } }
  });
  assert.deepEqual(await pipeline.handleEvent({ type: "UNKNOWN" }), {
    commands: [], deliveries: []
  });
  assert.equal(sent, false);
});

test("requires a presentation bridge and sender", () => {
  assert.throws(() => createUnityDuelEventPipeline({}), /bridge/);
  assert.throws(() => createUnityDuelEventPipeline({
    presentationBridge: { handleEvent: () => [] }
  }), /sender/);
});
