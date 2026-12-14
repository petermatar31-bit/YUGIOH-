# Unity presentation event bridge

## Responsibility boundary

The JavaScript duel core remains authoritative for duel state, legal actions, card effects, battle outcomes, and turn progression. Unity is a renderer and input surface only. It must not infer that a summon, attack, or effect is legal because an animation was requested.

The presentation flow is:

1. A rules operation produces a presentation event.
2. `createDuelPresentationBridge` translates supported events into renderer-independent monster commands.
3. `createUnityCommandAdapter` wraps each command in the versioned envelope.
4. `createUnityPresentationSender` serializes and passes each envelope to a host-supplied `sendJson` transport function, preserving send order.
5. Unity's `UnityMonsterCommandReceiver.ReceiveJson(string)` validates the envelope and triggers an allow-listed Animator parameter.

## Protocol version 1

One command is one JSON object. For line-oriented transports, send one JSON object per line (NDJSON).

```json
{
  "protocol": "yugioh-unity",
  "protocolVersion": 1,
  "sequence": 1,
  "kind": "monster_command",
  "monsterId": "dark-magician-placeholder",
  "action": "summon",
  "animation": "summon_intro",
  "vfxProfile": null,
  "audioProfile": null,
  "payload": {
    "zone": "A-M1",
    "playerId": "player-a"
  }
}
```

## Host transport integration

The sender deliberately does not invent a connection method. The application hosting the JavaScript core must supply `sendJson(serializedEnvelope, envelope)`. It must deliver the JSON to the Unity runtime and resolve when the transport accepts the message; it should reject on connection failure. The sender queues asynchronous calls in order.

Example host wiring (the actual `transport` must be implemented by the host application):

```js
const sender = createUnityPresentationSender({
  adapter: createUnityCommandAdapter(),
  sendJson: (json) => transport.send(json)
});
await sender.sendCommand({
  monsterId: "dark-magician-placeholder",
  action: "summon"
});
```

A successful sender result means only that the injected transport resolved. It does not prove Unity played an animation or that the gameplay action was legal.

## Unity receiver

Attach `UnityMonsterCommandReceiver` to a scene object and register each presentation monster ID with its Animator in the Inspector. The receiver checks protocol/version, kind, increasing sequence, action allow-list, and registered actor ID. It uses a requested animation only if it matches an existing Animator Trigger parameter; otherwise it tries a fixed action fallback.

## Safety and current limitations

- The JavaScript rules core owns all duel state and gameplay decisions.
- Commands are presentation metadata only; Unity cannot modify LP, card zones, chain state, or battle outcomes through this interface.
- The C# receiver uses Unity `JsonUtility` with a constrained payload class. Additional payload fields are ignored.
- The sender is transport-agnostic. No WebSocket, HTTP endpoint, local socket, or browser-to-Unity connection is implemented by this change.
- No Android build or Unity Editor compilation/runtime test has been performed.
- The existing rules core remains a prototype, not a complete official Yu-Gi-Oh! rules engine.
