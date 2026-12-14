# YUGIOH REALISTIC DUEL — Game Design

## Platform
- Android phones first; Google Play Store is the intended distribution channel.
- Initial test device: Infinix GT 30 Pro.
- Graphics presets: Low, Medium, High, Ultra, with device-appropriate defaults.
- Development is phone-only until a PC becomes available. Full high-end 3D production may later require PC-class hardware.

## Camera system
- First-person: drawing cards, inspecting the hand, reading effects, and choosing a card.
- Third-person: Standby Phase, Main Phase 1, Main Phase 2, End Phase, and tactical battlefield decisions.
- Cinematic: anime-inspired camera work for summons, signature attacks, and selected dramatic effects. Important information and response windows must remain accessible; repeated cinematics should be shorten-able or skippable.

## Standard turn sequence
1. Draw Phase.
2. Standby Phase.
3. Main Phase 1.
4. Battle Phase.
5. Main Phase 2.
6. End Phase.

The rules engine determines legal actions. Camera state does not.

## Living monsters
Monsters physically manifest in the arena. They can idle, walk, turn toward opponents, react to commands and game events, attack, and react to battle outcomes. Free movement is visual only. It must not change card zones, targeting, battle positions, or rules calculations.

## Summoning and destruction
A summon is validated before the presentation plays. Use both cinematic magical effects and physical reactions/defeat animations. The actual card effect and rules result always determine the outcome.

## Controls
Touch controls are primary: select cards, drag/drop where useful, choose targets, respond to chains, and manage phases. Gestures and voice commands are optional shortcuts. Every action must be validated by the rules engine and remain available through touch UI.

## Modes
Single-player AI first, with different strategies and difficulty. Online private, ranked, and tournament duels later, after rules and state synchronization are reliable.

## Rules and card pool
Target vision: the complete official Yu-Gi-Oh! card pool and authentic TCG rules, including summoning restrictions, effects, chains, phases, and victory conditions. Build a scalable card schema and rules architecture, then add and test card data/effects in batches. Do not claim unimplemented cards are supported. Use authorized or lawfully usable references. Commercial use of official franchise material requires appropriate rights.

## Characters, decks, and progression
New players choose a starter character and receive a signature starter deck, then progress toward full custom deck building. Include a story campaign plus free progression through duels, missions, achievements, events, and rewards. The story vision includes anime-inspired campaigns only where properly licensed, plus a separate original campaign with original characters and rivals.

## Arenas
Include ancient fantasy arenas, futuristic stadiums, and real-world locations. Arenas may unlock through progression.

## Store
Optional real-money bundles with clearly disclosed contents and prices. Keep competitive play fair; avoid paid randomized loot boxes. Use Google Play Billing if purchases are implemented, with appropriate parental purchase controls.

## Audio
Give monsters distinct audio identities, battle calls, and movement/attack/defeat sounds using original or properly licensed material. Do not assume permission to reuse anime voice recordings or music.

## Mobile visuals
Expose scalable settings for resolution, textures, shadows, monster detail, effects, and frame rate. Profile on real devices and degrade gracefully on lower-end phones.
