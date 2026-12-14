import test from "node:test";
import assert from "node:assert/strict";
import { createUnityWebGLTransport } from "./unity-webgl-transport.js";

test("forwards JSON to the configured Unity WebGL receiver", () => {
  const calls = [];
  const transport = createUnityWebGLTransport({
    getUnityInstance: () => ({
      SendMessage: (...args) => calls.push(args)
    })
  });

  transport.sendJson('{"protocol":"yugioh-unity"}');
  assert.deepEqual(calls, [[
    "Presentation Command Receiver",
    "ReceiveJsonFromWebGL",
    '{"protocol":"yugioh-unity"}'
  ]]);
});

test("supports custom receiver names", () => {
  const calls = [];
  const transport = createUnityWebGLTransport({
    getUnityInstance: () => ({ SendMessage: (...args) => calls.push(args) }),
    receiverObjectName: "DuelBridge",
    receiverMethodName: "Accept"
  });
  transport.sendJson("{}");
  assert.equal(calls[0][0], "DuelBridge");
  assert.equal(calls[0][1], "Accept");
});

test("rejects when Unity is not ready", () => {
  const transport = createUnityWebGLTransport({ getUnityInstance: () => null });
  assert.throws(() => transport.sendJson("{}"), /not ready/);
});

test("requires a real Unity SendMessage function and JSON text", () => {
  const transport = createUnityWebGLTransport({
    getUnityInstance: () => ({})
  });
  assert.throws(() => transport.sendJson("{}"), /SendMessage/);
  assert.throws(() => createUnityWebGLTransport({}), /getUnityInstance/);
  assert.throws(() => transport.sendJson(""), /JSON envelope/);
});
