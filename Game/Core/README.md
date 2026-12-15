# Playable Core Prototype

This folder contains the first engine-independent gameplay systems.

## Files
- `duel-core.js` — duel state, effect handler registry, initial generic effect handlers, activation queue, prototype chain resolution, and turn advance.
- `zone-core.js` — explicit prototype actions for setting Traps, activating/replacing Field Spells, moving field cards to the Graveyard or Banished Zone, recovering cards, and testing Extra Deck placement into shared Extra Monster Zones.
- `zone-core.test.js` — tests for field-zone movement and Extra Deck zone occupancy.
- `duel-core.test.js` — automated tests for the initial core behavior.
- `monster-presentation.js` — renderer-independent actor controller that maps monster actions to animation/VFX/audio profile data.
- `battle-core.js` — initial Battle Phase attack declaration and battle outcome prototype.
- `battle-core.test.js` — automated tests for basic battle outcomes.
- `summon-core.js` — initial Normal Summon, Tribute Summon, monster Set, and trusted Special Summon hook.
- `summon-core.test.js` — automated tests for the initial summon prototype.
- `advanced-summon-core.js` — trusted procedure registry and material-movement framework for Ritual, Fusion, Synchro, Xyz, Link, and Pendulum summons.
- `advanced-summon-core.test.js` — tests for advanced summon procedure registration and resolution.
- `duel-presentation-bridge.js` — translates summon and battle events into renderer-ready monster animation commands.
- `duel-presentation-bridge.test.js` — tests the rules-to-presentation bridge.

## Run the tests
Requires Node.js 18 or newer:

```sh
npm test
```

## Current prototype features
- Two-player duel state.
- Deck, hand, field, graveyard, banished, and Extra Deck zones.
- Initial generic handlers: draw, gain/change Life Points, destroy a field card, and modify a monster's ATK/DEF.
- Effect activation and a basic last-in-first-out chain queue.
- A once-per-turn activation flag and handler-specific activation-cost hooks.
- Turn advance and per-player Normal Summon/Set allowance tracking.
- Initial summoning support: five Main Monster Zone slots, Level-based tribute requirements for the basic prototype, face-up Normal Summon, face-down Defense Position Set, and a trusted Special Summon legality hook.
- Advanced summon framework with trusted method-specific validators for Ritual, Fusion, Synchro, Xyz, Link, and Pendulum; validated material movement to Graveyard, banishment, face-up Extra Deck, or Xyz overlay materials.
- Initial Battle Phase prototype: attack declaration, direct attacks, attack-position battles, defense-position battles, battle damage, and basic attack-use flags.
- Prototype zone actions: face-down Trap placement in a real Spell/Trap slot, dedicated Field Spell placement/replacement, field-to-Graveyard and field-to-Banished movement, recovery from either zone to hand, and a clearly labeled Extra Deck test summon into one of two shared Extra Monster Zones.\n- A generic Trap response prototype: a defending player can consume a face-down Set Trap to cancel a declared attack. The browser CPU can Set a Trap during its turn and automatically use it against the next player attack. The browser CPU now declares a basic attack during its Battle Phase and pauses so the player can choose to activate a Set Trap or allow the attack to resolve.
- Monster presentation commands for idle, movement, summon, attack, reactions, victory, defeat, and destruction.

## Important limitations
This is not yet a complete official Yu-Gi-Oh! TCG rules engine and is not yet a complete playable 3D game. The current chain implementation is a deliberately simplified prototype. It does not yet implement the full priority/timing framework, complete costs, full target legality and revalidation, activation/effect negation, simultaneous trigger ordering, all summoning procedures, battle rules, or authoritative card rulings. The battle prototype still omits the complete official response/priority timing framework, effect-based battle modifications, battle-damage replacement/prevention, and many official edge cases. The new generic attack-negation Trap is a test mechanic only; it is not a card-specific ruling or full Counter Trap implementation. The battle resolver explicitly refuses to resolve an attack once this prototype response has cancelled it. It is a foundation for further implementation, not a rules-complete battle simulator.

The summoning system is still incomplete: it does not yet implement all official summon restrictions and exceptions, Flip Summons, complete Ritual/Fusion/Synchro/Xyz/Link/Pendulum procedures, Link-arrow and Extra Monster Zone legality, or card-specific summon effects. The advanced summon framework only executes a method when a trusted rules validator is registered; it does not contain all official material recipes or summon restrictions yet. Its generic Special Summon callback is only an integration hook and must be supplied by trusted rules code.

The zone action module and browser playtest are still a limited prototype: they do not implement all card-specific restrictions, complete Trap timing/response rules, full Field Spell effects, official Extra Deck summon procedures, Link arrows, or all official zone rules. The monster controller and presentation bridge emit commands for a future renderer; they do not themselves render models or animations. A real 3D engine adapter, monster models, rigs, animations, VFX, and audio assets are still required. A graphics engine adapter and original or properly licensed assets are still required.

Never mark a card as fully supported merely because its effect data exists. Implement and test each effect and its interactions before claiming rules coverage.


## Arena and renderer documentation
- See [Arena Scene Specification](../../docs/ARENA_SCENE_SPEC.md) for the physical arena layout, camera modes, Android graphics tiers, and vertical-slice acceptance criteria.
- See [Rendering Layer Contract](../Rendering/README.md) for the engine-neutral adapter boundary and command-handling requirements.
- The browser playtest now has a CSS perspective arena, holographic placeholder silhouettes, 3D card tilt/shine, and short summon/attack/spell/trap overlays. These are presentation effects only, not actual 3D monster meshes or a native 3D engine.
- These documents are specifications only. A real 3D scene, renderer adapter, and Android build remain unimplemented.


## Dark Magician effect port
- `dark-magician-effects.js` — first modular card-specific effect port: Soul Servant's Graveyard effect. Register it on an effect registry with `registerDarkMagicianEffects(registry)`, then activate it through the existing `activateEffect()` chain API using handler ID `soul_servant_gy_draw`.
- `dark-magician-effects.test.js` — tests distinct-name counting across both players' fields and Graveyards, face-down/non-monster exclusions, source-card availability, Deck capacity, banishment, and drawing.

Example setup:

```js
import { createDefaultEffectRegistry } from "./duel-core.js";
import { registerDarkMagicianEffects } from "./dark-magician-effects.js";

const registry = createDefaultEffectRegistry();
registerDarkMagicianEffects(registry);
```

The Soul Servant handler is a focused first port, not a claim that the full Dark Magician card suite or all official TCG timing/rulings are implemented. It expects card objects in the modular core's zones and uses the core's existing once-per-turn activation mechanism.


### Additional Dark Magician effect integration
- `dark-magician-effects.js` now also registers `magicians_navigation_gy_negate`: it checks that Magician's Navigation is still in its controller's Graveyard, revalidates a face-up opponent Spell/Trap target at resolution, banishes Navigation, and records a turn-scoped effect negation.
- `duel-core.js` now records effect negations and skips resolution of later chain links whose source card is currently negated. Turn advance clears expired negations.
- Tests were added for Navigation's target validation path, banishment, chain-link negation, and expiry. This is still a simplified prototype: it does not yet model every continuous effect, activation negation, or all official Spell Speed/timing rules.


### Dark Magician card-effect progress
- The effect registry supports handler-specific activation-cost hooks. Soul Servant's Graveyard effect and Magician's Navigation's Graveyard effect banish their source cards at activation; their effects are processed later during chain resolution.
- Magician's Rod has a focused Normal Summon search handler. It checks that the face-up Rod was Normal Summoned this turn, then searches the Deck for a Spell/Trap whose stored rules-text field contains the exact quoted card name "Dark Magician". The selected card is moved to the hand.
- These are prototype handlers, not full card implementations: the engine still needs complete trigger scheduling, official timing/chain rules, robust card-text data, and broader interaction tests. The Rod search is currently invoked through the effect API after the Normal Summon event; automatic trigger placement is not implemented.


- `dark_magical_circle_activation_search` models Dark Magical Circle's activation search over the top three cards only. The caller supplies the selected eligible card ID and may supply the order of the two remaining inspected cards.
- `dark_magical_circle_summon_banish` models its follow-up trigger after a Dark Magician summon: it targets one card on the opponent's field and moves it to the Banished Zone. Summon events now include the summoned card name and turn number for this check.
- Trigger scheduling and automatic selection UI are not implemented. These handlers must be invoked by trusted game logic at the correct event window; this is not a complete official timing/rulings implementation.


### Browser card-effect test lab
- Open `Playtest/effects.html` from the GitHub Pages playtest site, or use the link on `Playtest/index.html`.
- The lab executes the current five Dark Magician-family prototype scenarios against the same modular rules modules used by automated tests and reports resulting zones.
- It is a focused effect test harness, not a complete TCG duel UI. Trigger placement is invoked explicitly in the harness where automatic event scheduling is not implemented.


### Summon-trigger queue (new)
- `duel-core.js` now initializes `pendingTriggers` for each duel. Optional trigger choices can be held there instead of being silently activated.
- `scheduleDarkMagicianTriggers(state, summonEvent)` queues a face-up Dark Magical Circle trigger after its controller summons Dark Magician, and queues Magician's Rod's search after Rod is Normal Summoned.
- `activateScheduledDarkMagicianTrigger(state, registry, { triggerId, targetCardId })` activates a queued effect through the existing chain API. Circle requires a selected opposing card; Rod does not.
- `passScheduledDarkMagicianTrigger(state, triggerId)` removes an optional trigger the player chooses not to activate.
- These functions are an explicit integration point: the duel UI must call the scheduler after recording each summon event and display the pending choices. They do not yet implement the full official trigger ordering, response windows, or automatic scheduler wiring across every summon source.
- `advanceTurn` now refuses to advance while pending trigger choices remain, preventing the prototype from silently dropping an unresolved opportunity.
- New automated tests cover Circle scheduling and resolution, Rod scheduling and search, invalid/face-down trigger sources, and passing an optional trigger.
