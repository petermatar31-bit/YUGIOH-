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


## Unity model import and binding contract

The Unity prototype uses an Inspector-assigned model hierarchy. Runtime command JSON must never contain a prefab path, asset-bundle path, URL, or arbitrary clip reference.

### Scene hierarchy

Use this separation when replacing the primitive actor:

- `MonsterActorRoot`: stable field position and orientation; register this root against the monster presentation ID.
- `VisualRoot`: imported model hierarchy beneath the actor root; mesh, materials, skeleton, and rig live here.
- `Animator`: assigned to the imported rig and driven by a reviewed Animator Controller.
- `UnityMonsterModelBinding`: attach to the actor root; assign Visual Root and Animator in the Inspector.

The binding component supports a configurable target height (4 metres for the first prototype profile), optional uniform visual scaling, and a basic renderer/Animator validation check. Keep model pivot and feet placement aligned so scaling does not move the actor's field anchor unexpectedly.

### Animator contract

Create trigger parameters matching the profile animation keys:

- `Idle`, `Walk`, `Turn`, `Summon`
- `Attack_A`, `Attack_B`
- `DamageReaction`, `Victory`, `Defeat`, `Destruction`

Use transitions with sensible exit times and interruption rules. If a model uses different clip names, map those names in its presentation profile and keep the Animator Controller parameters consistent with the receiver's allow-listed dispatch. Test every trigger in the Unity Editor before connecting it to duel events.

### Import and validation checklist

1. Import only an original or properly licensed model and record its provenance and permitted use.
2. Set the rig type appropriate to the character; do not force non-humanoid creatures into a humanoid rig.
3. Assign the visual hierarchy and Animator in the Inspector.
4. Confirm the model faces the agreed forward axis and its feet rest at the actor anchor.
5. Fit the visual hierarchy to the target height and inspect its bounds in the arena.
6. Verify all required Animator triggers exist and play the intended clips.
7. Check material count, texture sizes, mesh complexity, shadow cost, and LOD transitions on target Android hardware.
8. Confirm the receiver still treats every animation as presentation only; the JavaScript rules core remains authoritative.

This binding is an import/inspection foundation, not a model importer, rig generator, animation creator, or tested Unity build.

## Per-card actor spawning

`UnityMonsterActorSpawner` provides a prefab-based path for creating separate scene actors when different duel card instances summon the same or different monster profiles.

### Scene setup

1. Add `UnityMonsterActorSpawner` to the same GameObject as `UnityMonsterCommandReceiver`.
2. Assign the receiver reference and an optional parent transform.
3. Add one `MonsterPrefabEntry` for each supported `monsterId`, assigning an original or properly licensed prefab with its model hierarchy and Animator.
4. Add all scene-authored `ZoneAnchorEntry` records. Each entry pairs an exact player ID and zone ID with a Transform anchor.
5. Ensure each prefab's actor root can accept `UnityMonsterZoneMovement`; the spawner adds it if absent.
6. Send summon commands with a unique `actorId`, registered `monsterId`, `playerId`, and `zone`.

The spawner creates at most one active actor per card-instance ID and registers that actor with the command receiver. Repeated summon commands for the same instance reuse the actor. Unknown monster profiles or zone pairs do not cause arbitrary asset loading or arbitrary positioning. `Despawn(actorId)` is available for scene lifecycle management; the rules/UI host must call it only after the authoritative game state says the instance should no longer be presented.

This is an integration component, not a supplied prefab library. No production monster prefab, model, rig, or animation controller is included. The Unity Editor scene still needs Inspector configuration and runtime validation.


## Starter Animator Controller generation

The Unity Editor menu item `YUGIOH > Create Starter Monster Animator Controller` creates `Assets/Animations/MonsterPrototype.controller` with the trigger parameters and matching states used by the receiver:

- `Idle`, `Walk`, `Turn`, `Summon`, `Attack`
- `Attack_A`, `Attack_B`, `Damage`, `DamageReaction`
- `Victory`, `Defeat`, `Destruction`

The tool creates the controller structure and Any State trigger transitions only. It does **not** create, import, or animate a character: the generated states have no motion clips. After creating it, assign real original/licensed clips to the matching states, review transition timing and interruption behavior, and assign the controller to the model's Animator in the Inspector. The tool overwrites the controller at the documented output path when run again, so preserve any customized controller before regenerating it.

This Editor utility is source-added but has not been compiled or run in Unity in this environment.


## Selected monster prefab validation

The Unity Editor menu item `YUGIOH > Validate Selected Monster Prefab` performs read-only structural checks on the selected prefab or scene actor. It reports renderer presence and world bounds, Animator/controller presence, required trigger parameters, and Animator states that have no Motion assigned.

A PASS means only that these structural checks passed. It does not prove the clips play correctly, the rig deforms correctly, the model is correctly oriented, the prefab spawns in the arena, or Android performance is acceptable. A missing Motion is reported as a warning because the controller scaffold intentionally starts without clips.


## Scene-authored monster orientation

The zone movement component now supports an in-place `TurnToZone(playerId, zoneId)` operation. It resolves the requested zone through the same Inspector-configured anchor table used for movement, then smoothly rotates the actor to that anchor's authored rotation without changing its position. The receiver routes authoritative `turn` commands to this operation when the event includes a known player and zone.

For predictable results, orient each zone anchor in the Unity scene so its forward direction represents the intended monster facing. The existing optional arena-center facing behavior remains available for zone movement. Turn requests with unknown zone keys are ignored by the movement component; no arbitrary rotation values are accepted from command JSON.

This is source-level integration only. The rotation coroutine and Animator turn trigger have not yet been tested together in Unity.


## Target-facing attack presentation

For an attack command with a known `targetCardId`, the Unity receiver now resolves that ID against its registered actor instances and asks the attacker's zone movement component to rotate toward the target actor before dispatching the attack animation trigger. Rotation is in place and uses the target actor's scene transform; command JSON cannot supply an arbitrary target position or rotation.

If the target instance is not registered or has no actor root, the receiver skips this facing adjustment and still dispatches the attack animation. Direct attacks without a monster target also keep their existing presentation path. This is visual behavior only and does not select targets or determine whether an attack is legal.

This source-level change has not yet been compiled or exercised in the Unity Editor.
