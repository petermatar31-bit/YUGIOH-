# Unity presentation event bridge

## Responsibility boundary

The JavaScript duel core remains authoritative for duel state, legal actions, card effects, battle outcomes, and turn progression. Unity is a renderer and input surface only. It must not infer that a summon, attack, or effect is legal because an animation was requested.

The presentation flow is:

1. A rules operation produces a presentation event.
2. `createDuelPresentationBridge` translates supported events into renderer-independent monster commands.
3. `createUnityCommandAdapter` wraps each command in the versioned envelope.
4. `createUnityPresentationSender` serializes commands in order.
5. `createUnityDuelEventPipeline` sends bridge-produced commands through the ordered sender.
6. `createUnityWebGLTransport` forwards each envelope through Unity WebGL's `SendMessage` API.
7. `UnityMonsterCommandReceiver.ReceiveJsonFromWebGL(string)` validates the envelope and dispatches it to a registered actor.

## Browser-to-Unity WebGL transport

This repository now includes `Game/Core/unity-webgl-transport.js`. It expects the host page to supply the live Unity WebGL instance returned by Unity's `createUnityInstance` function.

Example host-page wiring:

```js
import { createUnityCommandAdapter } from "./unity-command-adapter.js";
import { createUnityPresentationSender } from "./unity-presentation-sender.js";
import { createUnityWebGLTransport } from "./unity-webgl-transport.js";

let unityInstance = null;

// In the Unity WebGL loader's createUnityInstance(...).then callback:
unityInstance = instance;

const transport = createUnityWebGLTransport({
  getUnityInstance: () => unityInstance
});

const sender = createUnityPresentationSender({
  adapter: createUnityCommandAdapter(),
  sendJson: (json) => transport.sendJson(json)
});

await sender.sendCommand({
  monsterId: "dark-magician-placeholder",
  action: "summon"
});
```

In the Unity scene, create a GameObject named `Presentation Command Receiver` and attach `UnityMonsterCommandReceiver`. Register the monster ID and Animator in its Inspector. The component exposes the public `ReceiveJsonFromWebGL(string)` method for Unity's `SendMessage` call.

This route requires the JavaScript duel UI and the Unity WebGL build to run in the same page, with the host page controlling the Unity instance. It does not connect Chrome to a separate native Unity app, another browser tab, or a remote Unity Editor.

`SendMessage` is a one-way call. The sender can confirm that the method call was issued, but it cannot confirm that Unity accepted the command or that an animation finished. A later acknowledgement channel would be needed for that.

## Protocol version 1

One command is one JSON object:

```json
{
  "protocol": "yugioh-unity",
  "protocolVersion": 1,
  "sequence": 1,
  "kind": "monster_command",
  "monsterId": "dark-magician-placeholder",
  "actorId": "player-a-card-17",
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

## Safety and current limitations

- The JavaScript rules core owns all duel state and gameplay decisions.
- Commands are presentation metadata only; Unity cannot modify LP, card zones, chain state, or battle outcomes through this interface.
- The C# receiver uses Unity `JsonUtility` with a constrained payload class. Additional payload fields are ignored.
- The WebGL transport is an adapter, not a complete host page or a built Unity WebGL game.
- No Unity Editor compilation, WebGL build, Android browser runtime test, or end-to-end animation test has been performed.
- The existing rules core remains a prototype, not a complete official Yu-Gi-Oh! rules engine.


## Prototype actor response

The generated prototype arena now creates a `Presentation Command Receiver`, registers the placeholder under the presentation ID `dark-magician-placeholder`, and adds `UnityPrototypeMonsterActor` to the placeholder root. When no Animator is assigned, the receiver uses this lightweight transform-based actor for summon, walk, turn, attack, damage reaction, victory, defeat, destruction, and idle demonstrations. This is temporary placeholder motion, not a production character rig or Dark Magician model.

The JavaScript `createUnityDuelEventPipeline` connects events from the existing presentation bridge to the sender. It only forwards commands returned by that bridge; it does not decide whether an action is legal. The host still needs to create the presentation registry/card catalog and call the pipeline after authoritative rules events.


## One-call browser runtime factory

The host can now create the complete browser-side chain with `createUnityDuelPresentationRuntime`:

```js
import { createUnityDuelPresentationRuntime } from "./Game/Core/unity-duel-presentation-runtime.js";

const runtime = createUnityDuelPresentationRuntime({
  getUnityInstance: () => window.yugiohUnityInstance,
  cardCatalog: {
    "your-duel-card-instance-id": "dark-magician-placeholder"
  },
  profiles: [{
    monster_id: "dark-magician-placeholder",
    profile_status: "placeholder",
    asset_rights: "original",
    animation_set: {
      summon: "Summon",
      attack: ["Attack"]
    }
  }]
});

// Call only after the authoritative duel core emits the event.
await runtime.handleEvent({
  type: "MONSTER_SUMMONED",
  cardId: "your-duel-card-instance-id",
  summonType: "NORMAL",
  zone: "MONSTER_1",
  playerId: "player-1"
});
```

The example card instance ID and Unity instance variable are host-owned placeholders. The page must assign the actual Unity WebGL instance after `createUnityInstance` resolves. The runtime factory does not create or build the Unity player, and `SendMessage` remains one-way: a successful send means the browser transport call ran, not that Unity confirmed the animation.


## Battle result presentation events

The battle prototype returns resolved results with `attackerCardId` and `targetCardId` (null for direct attacks). The caller can forward the result to the presentation pipeline as:

```js
await runtime.handleEvent({
  eventType: "BATTLE_RESOLVED",
  ...battleResult
});
```

The presentation bridge maps destroyed card IDs to the `destruction` action. When the authoritative result is `ATTACKER_DESTROYED` or `DEFENSE_POSITION_SURVIVED`, it can also send a `damage_reaction` to the identified surviving target. Missing participant IDs are ignored rather than guessed. These commands only animate the outcome already decided by the rules core.


## Summon placement and trusted zone anchors

The Unity receiver now forwards a summon command's `playerId` and `zone` to `UnityMonsterZoneMovement`. The movement component resolves that pair against anchors registered by the scene. The command never supplies a world position, prefab path, or arbitrary transform.

The prototype bootstrap registers five anchors for each player using IDs `monster_1` through `monster_5`. A summon command moves the registered actor to the matching anchor and turns it toward the arena center. Unknown or unregistered zone IDs are ignored by the movement component.

This is a visual placement prototype. It does not reserve zones, validate summon legality, or move cards in the rules state; those remain responsibilities of the JavaScript duel core. The current bootstrap has one placeholder actor, so multiple simultaneous monster instances still require per-card actor registration and a production scene setup.


## Per-card actor identity

Presentation commands now carry both `monsterId` (the shared monster/model profile) and `actorId` (the unique duel card instance). The bridge uses the source card instance ID as `actorId`; the adapter defaults it to `monsterId` only for older callers.

Unity can register multiple actors that share one monster profile by using the overload `RegisterActor(actorId, monsterId, actorRoot, animator)`. The receiver resolves the unique actor ID first and retains a profile-ID fallback for older protocol callers. This lets two copies of the same monster use separate transforms and Animators without confusing their presentation commands.

The prototype bootstrap still registers only one placeholder actor. A production scene must instantiate or author one actor root per active monster card, register each unique card-instance ID, and give each actor its own zone movement component. This change establishes identity and routing; it does not yet implement a production actor prefab pool or a full five-monster scene.


## Authoritative monster removal and actor cleanup

When the rules core emits `MONSTER_REMOVED` with the exact `cardId`, the presentation bridge creates a `despawn` command for that card instance. Unity resolves the unique `actorId`, asks the scene spawner to destroy that actor if it was dynamically spawned, and removes the actor registration. A later command for the removed instance is rejected instead of falling back to another copy that shares the same monster profile.

Despawn is intentionally separate from the destruction animation. A monster can leave the field for many reasons; the authoritative rules event decides when the actor is removed. If a visual destruction animation is required, send its presentation command first and send `MONSTER_REMOVED` only when the rules/UI lifecycle says the instance should be removed. Animation-completion acknowledgement is not implemented yet.


## Authoritative monster zone movement

When the rules layer has already changed a monster's zone, the host may forward a `MONSTER_MOVED` event containing the exact `cardId`, `playerId`, and destination `zone`. The presentation bridge maps it to a `walk` command. Unity resolves the player/zone pair against scene-authored anchors and moves the matching actor there while dispatching its configured Walk animation.

This is presentation routing only. The event must be emitted after the authoritative duel state has been updated; this bridge does not move cards in the rules state, choose a destination, or validate whether a card effect permits movement. Unknown anchors are ignored by the Unity movement component.


## Authoritative monster turning

After the duel/UI layer has decided a monster should change orientation, it may forward `MONSTER_TURNED` with the exact `cardId` and optional `playerId`, `facing`, and `reason`. The bridge emits a `turn` command for that card instance. The selected model's Animator Controller must provide the configured Turn trigger or the receiver's fixed `Turn` fallback trigger.

The optional facing value is descriptive metadata in this prototype; the current Unity receiver does not interpret arbitrary facing strings as world rotations. Scene-authored orientation logic remains responsible for any exact final facing.


## Sequenced targeted attack presentation

For a targeted attack, Unity first resolves the target card instance to its registered scene actor. If the attacker has a zone movement component and a valid direction to that target, the receiver starts the in-place turn and waits for its movement coroutine to finish before dispatching the attack trigger. This avoids starting the attack animation in the same frame as the turn.

If the target cannot be resolved, the attacker has no movement component, or the turn cannot start (for example, both actors share the same horizontal position), the attack presentation uses the immediate fallback. Direct attacks remain immediate. The completion callback is presentation-only; it does not delay, approve, or alter the authoritative duel result.

This sequencing is source-level only and still requires Unity Editor compilation and animation timing tests. The configured turn duration must be coordinated with the authored turn animation to avoid a visible pause or overlap.
