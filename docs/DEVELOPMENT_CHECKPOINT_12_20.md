# YUGIOH REALISTIC DUEL — Development Checkpoint

Last local HTML build: **12.20**  
GitHub repository: https://github.com/petermatar31-bit/YUGIOH-  
Working branch: `YUGIOH-REALISTIC-DUEL`

## Preservation rules
- Version 12.9 is the protected baseline. Never overwrite, modify, or delete it.
- Each subsequent version must be a separate, versioned file.
- Continue development from the latest verified build, not from an older branch or unrelated prototype.
- Do not claim a feature is complete or tested unless it has actually been verified.
- Every future update should be committed to this branch and supplied as a downloadable HTML build.

## Current local build: 12.20
The latest downloadable build in the ChatGPT working files is `YUGIOH_REALISTIC_DUEL_12_20.html`.
It includes the automatic Game Update panel shown once per app session when the main menu opens, with Update, Patch Notes, and Version History tabs. The visible Game Update menu button remains available.
The update panel is a local informational panel; it does not download updates from a server.

## Development history recorded from the project handoff
- 12.9: User-designated protected working baseline.
- 12.10: Separate development copy for AI/rules work; do not treat it as the protected baseline.
- 12.11: Intended Main Phase 1 / Battle Phase navigation adjustment.
- 12.12: First-turn Battle Phase and attack restriction work.
- 12.13: Embedded DUEL audio asset work.
- 12.14: Duel-end result and Story-page return flow.
- 12.15: Follow-up duel-end detection/transition fix.
- 12.16: Removed 3D monster presentation in favor of card animations; update screen work.
- 12.17: Chain/effect-engine status and update-panel adjustments.
- 12.18: Game Update panel moved into the menu flow.
- 12.19: Visible Game Update menu button.
- 12.20: Game Update panel automatically opens when the main menu first appears in an app session.

## Card/effect engine status
The complete current TCG card pool and all effects are **not** implemented. Continue in verified batches. For each card, implement and test official activation conditions, costs, targets, chain legality, resolution, negation, timing, and usage limits. Do not invent card text or rulings. Do not mark an effect playable merely because its text is present in the database.

## Important validation caveat
The 12.20 HTML file was created locally and its five non-empty inline JavaScript blocks passed syntax checks. This is not a live Android gameplay test. The GitHub connector used in this session can read and write repository text files, but does not provide a direct local-binary upload handoff for the 10 MB HTML build. Therefore this checkpoint records the current state, but **does not contain or back up the 12.20 HTML binary itself**. The actual build still needs to be uploaded to the repository using a file-capable Git workflow.
