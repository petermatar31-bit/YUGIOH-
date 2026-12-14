# Monster 3D Presentation Pipeline

## Goal
Every monster in the supported card pool should have a distinct 3D presentation identity. The game must not be built around one showcase monster.

## Shared runtime, individual identity
Do not create a separate animation engine for every monster. Build shared systems:
- Rig and skeleton compatibility profiles.
- Animation state machine.
- Locomotion and turning controller.
- Summon sequence framework.
- Attack/action animation slots.
- Damage and defeat reactions.
- VFX attachment points and effect profiles.
- Audio event profiles.
- Mobile level-of-detail and memory management.

Each monster gets a data-driven presentation profile using `Game/Data/monster-presentation.schema.json`.

## Per-monster content
Where the monster is intended to appear in 3D, its profile should define:
- Model and rig.
- Idle and locomotion animations.
- Turn and orientation behavior.
- Summon entrance.
- One or more attack actions appropriate to its identity.
- Damage, defeat, and destruction reactions.
- VFX profile and attachment points.
- Audio profile.
- Scale, collision, and mobile LOD settings.

A monster can use shared base animations when appropriate, but distinctive monsters should receive tailored actions. The system must support non-humanoid rigs, flyers, serpents, multi-legged creatures, and other body plans rather than assuming every monster walks like a human.

## Asset production stages
1. **Placeholder** — simple geometry to test scale and camera.
2. **Blockout** — silhouette, proportions, and arena footprint.
3. **Model** — optimized mesh and materials.
4. **Rig** — suitable skeleton or creature rig.
5. **Animation** — idle, locomotion, summon, attacks, reactions.
6. **VFX/audio** — original or licensed effects and sound.
7. **Integration** — bind the profile to card identity and summon/battle events.
8. **Optimization** — LODs, texture budgets, shader variants, animation cost.
9. **QA** — test camera framing, clipping, touch readability, and thermal performance on target phones.

## Scale strategy
The full card pool may contain many monsters. Use shared rigs, reusable animation libraries, modular VFX, procedural secondary motion where suitable, and asset bundles. Do not promise a bespoke high-detail model and unique animation set for every monster in the first build.

## Mobile constraints
- Load only monsters needed for the current duel and nearby UI.
- Use LODs and texture streaming or platform-appropriate equivalents.
- Limit simultaneous expensive effects.
- Provide lower-cost material and shadow variants.
- Profile sustained sessions on actual Android devices.
- Avoid loading the entire monster universe into memory.

## Rights and provenance
Only use original or properly licensed models, textures, animations, effects, voices, and music. Record creator, source, license, permitted use, and attribution requirements for every external asset. Do not extract assets from Yu-Gi-Oh! games or anime.
