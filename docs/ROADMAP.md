# Development Roadmap

## Stage 0 — Foundation
- [x] Create dedicated GitHub repository.
- [x] Record Android-first constraint and Google Play target.
- [x] Record camera, monster, rules, and progression decisions.
- [x] Record AI-first and online-later plan.
- [x] Record full-card-pool target with staged implementation.
- [ ] Compare engines and choose after an Android prototype.
- [ ] Define original placeholder art/audio pipeline.

## Stage 1 — Technical proof of concept
- [ ] Select practical engine/workflow.
- [ ] Create minimal Android project shell.
- [ ] Display a basic 3D arena.
- [ ] Add touch UI.
- [ ] Add first-person card inspection mock-up.
- [ ] Add third-person tactical camera.
- [ ] Add cinematic camera transition.
- [ ] Profile on Infinix GT 30 Pro.

## Stage 2 — First monster prototype
- [ ] Add original or placeholder 3D monster.
- [ ] Add idle, walk, turn, and attack states.
- [ ] Connect animations to validated duel events.
- [ ] Add original temporary sound effects.
- [ ] Test performance and memory.

## Stage 3 — Duel rules foundation
- [ ] Implement turn and phase state machine.
- [ ] Implement deck, hand, field, graveyard, and banished-zone data.
- [ ] Implement summon and activation validation.
- [ ] Implement chain/response windows.
- [ ] Implement battle and victory calculations.
- [ ] Add automated rules tests and regression fixtures.

## Stage 4 — First playable single-player duel
- [ ] Connect card UI to the rules core.
- [ ] Connect legal summons to monster presentation.
- [ ] Add a simple legal-action AI.
- [ ] Add match start, turn end, and result screens.
- [ ] Test complete matches on Android.

## Stage 5 — Content and progression
- [ ] Add card types and summoning mechanics.
- [ ] Add effect handlers in tested batches.
- [ ] Expand original monster models and animations.
- [ ] Add arena families.
- [ ] Add campaign, progression, and deck builder.

## Stage 6 — Online
- [ ] Design authoritative multiplayer service.
- [ ] Add private matches and reconnect handling.
- [ ] Add ranked play, tournaments, and safety/moderation tools.

## Stage 7 — Release readiness
- [ ] Confirm IP permissions or use original content.
- [ ] Complete privacy and data-safety review.
- [ ] Implement transparent purchases through platform billing.
- [ ] Test across Android devices.
- [ ] Meet current Google Play requirements.
- [ ] Prepare store listing and release testing.

## Completion rule
A task is complete only when the relevant files exist and the feature has been tested. Do not mark plans or mock-ups as implemented features.


## Expanded full-card and full-monster workstream
- [ ] Finalize and validate the card, effect, and monster-presentation schemas.
- [ ] Select an authorized card-data source and document usage rights.
- [ ] Implement the effect registry and safe handler interface.
- [ ] Implement chain construction and resolution tests.
- [ ] Add reusable handlers in tested groups.
- [ ] Build card/effect ingestion and coverage reporting.
- [ ] Establish creature rig families for humanoid, dragon, beast, flying, serpent, and other body plans.
- [ ] Build shared locomotion, summon, attack, reaction, and VFX systems.
- [ ] Create an asset production and rights-tracking workflow.
- [ ] Add monster presentation profiles in batches.
- [ ] Profile asset loading, LODs, memory, and thermal performance on Android.


## Summoning system prototype
- [x] Add initial Normal Summon and Tribute Summon functions.
- [x] Add face-down Defense Position monster Set.
- [x] Add five-slot Main Monster Zone allocation.
- [x] Track each player's Normal Summon/Set allowance.
- [x] Add a trusted legality hook for future Special Summon procedures.
- [ ] Implement complete official summon restrictions and card-specific exceptions.
- [ ] Implement Flip, Ritual, Fusion, Synchro, Xyz, Link, and Pendulum procedures.
- [ ] Add Extra Monster Zones and linked-zone legality.
- [ ] Connect summon events to 3D summon animations and arena placement.


## Advanced summoning framework
- [x] Add Extra Deck to player duel state.
- [x] Add trusted, method-specific procedure registry for Ritual, Fusion, Synchro, Xyz, Link, and Pendulum.
- [x] Validate selected materials and their source zones before committing a summon.
- [x] Support material destinations: Graveyard, banished, face-up Extra Deck, and Xyz overlay materials.
- [x] Add automated tests for framework behavior and material movement.
- [ ] Implement authoritative method-specific material rules and card-specific summon restrictions.
- [ ] Implement Link arrows, Extra Monster Zones, and linked Main Monster Zone legality.
- [ ] Implement Pendulum scales and simultaneous Pendulum Summon selection limits.
- [ ] Connect each advanced summon event to dedicated 3D summon sequences and VFX.


## Arena and rendering architecture
- [x] Specify symmetrical arena composition, duelists, field anchors, and monster actor presentation.
- [x] Specify camera modes and touch-first cinematic controls.
- [x] Define Android graphics tiers and on-device profiling requirements.
- [x] Define engine-neutral renderer responsibilities and rules/presentation boundary.
- [ ] Build the same minimal arena scene in candidate engines.
- [ ] Select the engine based on measured Android performance and practical development workflow.
- [ ] Implement the first real renderer adapter and connect it to validated presentation events.
- [ ] Verify that animation skip/failure cannot change duel state.


## TCG integration implementation tracker
- [x] Add an on-demand TCG card catalogue search panel to Game Update.
- [x] Add TCG rules overview and official Konami rulebook link.
- [x] Add API-fed TCG Forbidden & Limited panel and official Konami list link.
- [x] Add Game Update effect-engine status panel with explicit coverage caveats.
- [x] Add safe declarative effect registry with trusted-handler gating.
- [x] Add tests for registry safety, timing checks, effect coverage, and metadata normalization.
- [ ] Establish and document permitted data source/redistribution rights for the complete card pool.
- [x] Extend safe card metadata normalization for Monster/Spell/Trap, Xyz, Link, Pendulum, and Extra Deck classification (metadata only).\n- [ ] Build full card metadata synchronization with version/date tracking and offline cache.
- [ ] Map every card effect into declarative definitions.
- [ ] Implement and test every individual effect and all required interactions.
- [ ] Encode and validate the complete official TCG rules and tournament policy.
- [ ] Make banlist snapshots reproducible and validate effective dates against Konami.
- [ ] Connect the modular effect registry to the actual duel runtime.
