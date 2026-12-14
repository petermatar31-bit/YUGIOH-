# Rendering Layer Contract

Status: engine-neutral interface guidance. No Unity/Unreal renderer or Android build is implemented by this document.

## Responsibility boundary

The duel core owns rules and state. The presentation bridge translates validated events into visual commands. The rendering adapter owns only scene objects, animation, camera, VFX, audio playback, and UI presentation.

The rendering adapter must not import or call rules mutation functions.

## Suggested adapter surface

An eventual engine adapter should expose equivalents of:

- initializeScene(config)
- setDuelist(playerId, presentationData)
- setZoneAnchors(playerId, zoneAnchorMap)
- spawnMonster(actorData, anchorId)
- playPresentationCommand(command)
- setCameraMode(mode, transitionOptions)
- setQualityPreset(preset)
- releaseActor(actorId)
- shutdownScene()

These are design-level names, not implemented APIs. The selected engine adapter may use idiomatic naming.

## Command handling rules

1. Accept only commands produced from validated game events or trusted presentation orchestration.
2. Use card instance IDs and event IDs for identity and deduplication.
3. Resolve zone anchors from the current presentation map; do not infer or change rules zones.
4. If an asset is missing, show a neutral placeholder and continue.
5. If an animation is missing or interrupted, finish presentation without delaying game resolution.
6. Do not let animation callbacks write to the duel state.
7. Never reveal face-down or otherwise hidden card identity.
8. Provide a reduced-motion and cinematic-skip path.

## Data shape guidance

A monster actor presentation record should contain only display data, for example:

- actorId: stable presentation actor identifier
- cardInstanceId: identifier linking to the rules-owned card instance
- profileId: approved monster presentation profile
- anchorId: presentation anchor corresponding to the rules-owned zone
- pose: display pose such as attack or defense
- visibility: display visibility permitted by the rules/UI layer

A command should include an eventId, type, and the minimum display payload required. Avoid copying the entire duel state into the renderer.

## Engine selection gate

Do not select Unity or Unreal based only on visual ambition. Build the same small test scene in the candidate engine(s), then compare:
- Android build and deployment workflow
- frame-time and memory on the target phone
- touch UI integration
- animation and VFX workflow
- asset import and iteration speed
- project size and device compatibility
- ability to maintain the project with the available development hardware

A phone-only workflow is suitable for reviewing specifications, managing source, and limited edits. It is not a realistic assumption for full 3D asset production and native engine builds. Plan for access to a PC or a suitable cloud build/development environment before the vertical slice.
