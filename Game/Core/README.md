# Playable Core Prototype

This folder contains the first engine-independent gameplay systems.

## Files
- `duel-core.js` — duel state, effect handler registry, initial generic effect handlers, activation queue, prototype chain resolution, and turn advance.
- `duel-core.test.js` — automated tests for the initial core behavior.
- `monster-presentation.js` — renderer-independent actor controller that maps monster actions to animation/VFX/audio profile data.
- `battle-core.js` — initial Battle Phase attack declaration and battle outcome prototype.
- `battle-core.test.js` — automated tests for basic battle outcomes.
- `summon-core.js` — initial Normal Summon, Tribute Summon, monster Set, and trusted Special Summon hook.
- `summon-core.test.js` — automated tests for the initial summon prototype.
- `duel-presentation-bridge.js` — translates summon and battle events into renderer-ready monster animation commands.
- `duel-presentation-bridge.test.js` — tests the rules-to-presentation bridge.

## Run the tests
Requires Node.js 18 or newer:

```sh
npm test
```

## Current prototype features
- Two-player duel state.
- Deck, hand, field, graveyard, and banished zones.
- Initial generic handlers: draw, gain/change Life Points, destroy a field card, and modify a monster's ATK/DEF.
- Effect activation and a basic last-in-first-out chain queue.
- A once-per-turn activation flag.
- Turn advance and per-player Normal Summon/Set allowance tracking.
- Initial summoning support: five Main Monster Zone slots, Level-based tribute requirements for the basic prototype, face-up Normal Summon, face-down Defense Position Set, and a trusted Special Summon legality hook.
- Initial Battle Phase prototype: attack declaration, direct attacks, attack-position battles, defense-position battles, battle damage, and basic attack-use flags.
- Monster presentation commands for idle, movement, summon, attack, reactions, victory, defeat, and destruction.

## Important limitations
This is not yet a complete official Yu-Gi-Oh! TCG rules engine and is not yet a complete playable 3D game. The current chain implementation is a deliberately simplified prototype. It does not yet implement the full priority/timing framework, costs, full target legality and revalidation, activation/effect negation, simultaneous trigger ordering, all summoning procedures, battle rules, or authoritative card rulings. The battle prototype also omits attack response windows, effect-based battle modifications, battle-damage replacement/prevention, and many official edge cases. It is a foundation for further implementation, not a rules-complete battle simulator.

The summoning system is still incomplete: it does not yet implement all official summon restrictions and exceptions, Flip Summons, Ritual/Fusion/Synchro/Xyz/Link/Pendulum procedures, Extra Monster Zones, or card-specific summon effects. Its generic Special Summon callback is only an integration hook and must be supplied by trusted rules code.

The monster controller and presentation bridge emit commands for a future renderer; they do not themselves render models or animations. A real 3D engine adapter, monster models, rigs, animations, VFX, and audio assets are still required. A graphics engine adapter and original or properly licensed assets are still required.

Never mark a card as fully supported merely because its effect data exists. Implement and test each effect and its interactions before claiming rules coverage.
