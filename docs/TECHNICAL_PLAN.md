# Technical Plan

## Status
Pre-production. No engine is selected yet. Compare candidate engines with a small Android prototype before committing.

## Architecture
Keep duel rules independent from cameras, animations, and rendering.

### Duel Core
A deterministic, testable layer responsible for turn/phase state, Life Points, card zones, legal actions, summoning, activations, chains, battle calculations, victory conditions, and action/event logs.

### Card Data
Use a versioned schema for card identity, types, attributes, stats, summoning requirements, effect definitions, supported effect handlers, and source/rights provenance. Do not store protected artwork or audio without documented permission.

### Presentation
Responsible for arena rendering, monster models, animation state, camera modes, cinematic sequences, visual effects, and audio cues. It reacts to validated game events; it never decides whether a move is legal.

### Input
Normalize touch, drag/drop, optional gestures, and optional voice commands into player intents. The Duel Core validates each intent.

### AI
Start with a simple local opponent that chooses only legal actions. Add strategy and difficulty after the basic duel loop works.

### Online
Defer until single-player is stable. Plan for server-authoritative match state, action validation, reconnect handling, and anti-cheat protections.

### Progression and saves
Store settings, campaign progress, unlocked content, and deck lists. Verify purchases and entitlements through platform services when implemented.

## First prototype scope
- One test arena and two player seats.
- A small set of original placeholder test cards.
- Draw and hand inspection.
- One validated summon path.
- One original or placeholder monster with idle, walk, turn, and attack states.
- First-person, third-person, and cinematic camera transitions.
- No claim of full card-pool support at this stage.

## Engine evaluation
Compare Android workflow, PC requirements, character animation, lighting/effects scalability, asset pipeline, project size, touch UI, licensing, and performance on the Infinix GT 30 Pro plus a lower-end reference device. Do not promise that a complete high-end 3D game can be authored, compiled, and published entirely from an Android phone.

## Performance measurements
Measure frame pacing, memory, thermal behavior, battery use, install size, loading time, and rendering cost with multiple animated monsters. Choose graphics presets only after profiling.

## Repository practices
Keep source under Game/, original assets under Assets/, and decisions under docs/. Document dependencies and licenses. Never commit API keys, passwords, or signing keys. Use small commits with clear messages.
