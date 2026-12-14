# Unity presentation event bridge

## Responsibility boundary

The JavaScript duel core remains authoritative for duel state, legal actions, card effects, battle outcomes, and turn progression. The Unity project is a renderer and input surface only. It must not infer that a summon, attack, or effect is legal because an animation was requested.

The flow is:

1. A rules operation changes duel state and records/produces a domain event.
2. `createDuelPresentationBridge` translates supported domain events into renderer-independent monster commands.
3. `createUnityCommandAdapter` wraps those commands in the versioned transport envelope below.
4. A Unity receiver validates the envelope and plays the requested presentation.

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

### Fields

- `protocol`: fixed string `yugioh-unity`.
- `protocolVersion`: integer; Unity must reject unsupported versions.
- `sequence`: positive, increasing integer within the adapter instance. Use it to detect duplicates or out-of-order delivery.
- `kind`: fixed string `monster_command`.
- `monsterId`: presentation profile identifier, not a card database ID.
- `action`: one of `idle`, `walk`, `turn`, `summon`, `attack`, `damage_reaction`, `victory`, `defeat`, `destruction`.
- `animation`, `vfxProfile`, `audioProfile`: optional profile keys; null means use the Unity project's default/no effect.
- `payload`: action-specific data. Treat it as presentation metadata only.

## Receiver requirements

- Validate protocol name, version, kind, sequence, monster ID, and action before dispatch.
- Ignore or log duplicate/out-of-order sequence numbers; never replay them as new gameplay actions.
- Resolve `monsterId` through a local allow-listed presentation registry. Do not load arbitrary paths or executable content from JSON.
- Unknown animation/VFX/audio keys should fall back safely and must not crash the scene.
- Missing monster presentation assets should produce a harmless placeholder/fallback.
- Never change LP, zones, card locations, chain state, or battle results from a presentation command.
- A command is not proof that an action is legal. The receiver must never send gameplay decisions back as trusted rules results.

## Current scope and limitations

The adapter serializes commands already produced by the existing presentation bridge. It does not yet connect the Unity runtime to JavaScript, provide a network transport, or implement a Unity C# receiver. The existing rules core is still a prototype and is not a complete official Yu-Gi-Oh! rules engine.
