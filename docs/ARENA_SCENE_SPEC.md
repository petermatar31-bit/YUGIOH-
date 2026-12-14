# Arena Scene Specification

Status: engine-independent production specification. This document does not claim that a 3D arena has been rendered or built.

## 1. Purpose and non-negotiable separation

The arena presents a duel in physical space while the rules core remains authoritative.

- The rules core decides whether an action is legal and computes every game result.
- The presentation layer receives validated events and displays them.
- Animation timing, actor movement, camera position, collision, VFX, and audio must never change card legality, target selection, zone occupancy, ATK/DEF, Life Points, or chain order.
- If presentation fails or an animation is skipped, the duel state must still resolve correctly.

## 2. Arena composition

The first prototype uses a compact, symmetrical arena designed for portrait and landscape Android testing.

### Duelists
- Duelist A and Duelist B stand at opposite ends of the arena.
- Both remain visible in the standard tactical camera.
- Each has a clearly readable Life Point display, name/portrait placeholder, and turn indicator.
- Character movement is cosmetic. Duelist location does not affect rules.

### Field
- Each player has five visibly distinct Main Monster Zone markers.
- Each player has five Spell/Trap Zone markers.
- Field Spell area, Graveyard, banished area, Deck, and Extra Deck locations are represented as clear UI/scene anchors.
- Extra Monster Zones are represented centrally and distinctly from the five Main Monster Zones.
- Pendulum Zone presentation must follow the selected official card/rules data model; do not hard-code an obsolete field layout.
- Zone anchors are presentation coordinates only. The rules core owns occupancy and legal placement.

### Monster actors
- A monster actor is associated with a card instance ID and a rules-owned zone.
- The renderer receives a stable actor ID, card/monster presentation profile ID, pose, and transform target.
- Idle, turn, locomotion, summon, attack, hit/reaction, destruction, and defeat are animation states, not game-state authorities.
- Free movement may add life to the scene, but the actor must return to its assigned display anchor and must not imply a different zone or battle position.
- Hidden information must remain hidden: face-down cards and unrevealed opponent cards cannot expose their identity through model, name, sound, effects, or UI.

## 3. Camera modes

Camera selection is driven by presentation state, never by rules calculations.

| Mode | Intended use | Required behavior |
|---|---|---|
| First-person card view | Drawing, inspecting, and viewing the hand | Show the player's card clearly; provide a reliable return to tactical view |
| Third-person tactical | Standby, Main 1, Main 2, End, and tactical choices | Keep both duelists and relevant field zones readable |
| Battle view | Attack declaration and battle resolution | Frame attacker, defender, and relevant field anchors without obscuring controls |
| Summon cinematic | Successful summon event | Show entrance and monster reveal; allow skip/fast-forward |
| Attack cinematic | Validated attack event | Show attack presentation while keeping the rules result independent |

Camera transitions must be interruptible. Reduced-motion settings should shorten or remove nonessential camera motion. Never lock touch controls behind a long cinematic.

## 4. Event-to-presentation contract

The renderer subscribes to presentation commands generated from validated game events.

Minimum command categories:
- DUEL_STARTED
- PHASE_CHANGED
- CARD_DRAWN
- SUMMON_RESOLVED
- MONSTER_MOVED
- ATTACK_DECLARED
- BATTLE_RESOLVED
- MONSTER_DESTROYED
- TURN_CHANGED
- DUEL_ENDED

Every command should carry an event ID and relevant card instance IDs. Commands should be safe to ignore, replay for visual recovery, or replace with a fallback animation. A duplicate event ID must not cause duplicate gameplay effects because the renderer has no gameplay authority.

## 5. Touch-first interaction

- Tapping a card selects it and opens its available actions.
- Dragging may suggest a destination, but the rules core must validate the final action.
- The UI must clearly distinguish legal, unavailable, and currently selected actions.
- Target selection must be explicit and validated by the rules core.
- Provide accessible tap alternatives for every drag gesture.
- Provide skip/continue controls for cinematic sequences.

## 6. Android graphics tiers

These are design targets, not measured performance claims.

| Setting | Rendering intent |
|---|---|
| Low | Reduced effects, simple lighting, lower-cost materials, limited simultaneous animation |
| Medium | Balanced lighting and effects, standard texture quality |
| High | Higher-quality materials, shadows, particles, and animation blending |
| Ultra | Highest supported quality, optional enhanced effects, only when device profiling allows |

All tiers must preserve gameplay readability and identical rules behavior. Quality settings may change visual fidelity only.

## 7. Performance and reliability requirements

- Profile on the Infinix GT 30 Pro as the first target device, then test lower-tier Android devices.
- Use level-of-detail models, texture budgets, pooled effects, compressed audio, and controlled concurrent particle counts.
- Avoid loading every monster asset into memory at duel startup.
- Use asynchronous asset loading with a neutral placeholder/fallback.
- Provide thermal and battery-aware quality reduction where supported.
- Record frame-time, memory, load-time, and crash data during tests.
- No performance target is considered met until measured on-device.

## 8. First vertical-slice acceptance criteria

The first arena slice is complete only when all of the following are demonstrated in a real engine build:

1. Two opposing placeholder duelists are visible.
2. Both players' field zones are represented accurately.
3. One placeholder monster can be summoned to a validated zone.
4. The monster can idle, turn, move cosmetically, and return to its assigned anchor.
5. Tactical, card-inspection, and summon camera modes work.
6. Touch controls remain usable during and after cinematic sequences.
7. Skipping an animation does not change the duel result.
8. Low/Medium/High/Ultra settings change presentation quality only.
9. A test confirms renderer commands cannot mutate the rules state.
10. The build is profiled on the target Android phone.

## 9. Asset and rights policy

Use original placeholder assets while the prototype is being built. Any Yu-Gi-Oh! names, card art, monster designs, anime likenesses, music, voice lines, or other protected materials require appropriate authorization for the intended use. Track source, creator, license, and permitted use for every production asset.
