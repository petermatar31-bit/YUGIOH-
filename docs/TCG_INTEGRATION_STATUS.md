# TCG Integration Status

Working branch: `YUGIOH-REALISTIC-DUEL`

## Current scope in the Game Update page
- TCG card catalogue search is available on demand through the configured external catalogue API.
- The card results show catalogue metadata and explicitly label effect implementation as not implemented / not verified.
- The TCG Rules panel contains a concise rules overview and links to Konami's official rulebook.
- The Forbidden & Limited panel loads TCG status data from the external catalogue API and links to Konami's official list. Confirm the effective date against Konami before tournament use.
- The Effect Engine panel explains the difference between catalogue data and executable, tested card effects.

## New engine foundation
- `Game/Core/card-effect-registry.js` stores declarative effect definitions separately from trusted JavaScript handlers.
- Unknown handlers are rejected.
- Only effects marked `tested` or `verified` with a registered trusted handler can execute through this registry.
- The metadata normalizer intentionally omits copied card rules text and artwork.
- Automated tests cover handler gating, timing checks, coverage reporting, and metadata normalization.

## Not complete
- The full TCG card pool is not stored locally or available offline. Search is on demand.
- The complete official TCG rulebook and all tournament policy edge cases are not encoded.
- The current banlist view is API-fed and must be checked against the official Konami list and its effective date.
- Most individual card effects do not have trusted handlers.
- The complete timing, chain, cost, target, resolution, and interaction rules are not implemented.
- The new effect registry has not yet been wired into the legacy single-file duel runtime as a complete effect execution path.

## Required implementation sequence
1. Establish a lawful card-data source and permitted use for the intended distribution.
2. Import card metadata in reproducible batches and track source/update dates.
3. Map each card's effects into declarative definitions without executing data-provided code.
4. Implement reusable trusted handlers and official timing/cost/target validation.
5. Add per-effect unit, chain, negative, interaction, and regression tests.
6. Mark effects tested only after those tests pass; mark verified only after authoritative rules review.
7. Add a reproducible update process for card metadata, rule references, and banlist snapshots.

Never report the full TCG database, full effect coverage, or rules-complete play as finished until each is actually delivered and validated.


## Metadata normalization update
- Normalized catalogue records now classify Monster, Spell, and Trap card categories separately from the provider's detailed type string.
- Xyz rank, Link Rating and Link Markers, Pendulum scale, Pendulum status, and Extra Deck monster status are kept in distinct fields.
- Provider rules text and card artwork remain excluded from local normalized metadata.
- Regression tests cover Xyz/Link/Pendulum field separation, Spell/Trap classification, and blank identity rejection.
- These fields describe catalogue metadata only; they do not implement summoning legality or card effects.


## Card-effect correctness pass
- Corrected the Soul Servant Graveyard effect's qualifying-name set to Dark Magician and Dark Magician Girl only; Palladium monsters are not counted.
- Corrected Dark Magical Circle's top-three search eligibility to include Dark Magician Girl and Spell/Trap records that specifically list either named card.
- Added regression tests for both corrections. These tests validate the current modular prototype only; full official TCG timing and in-game UI wiring remain separate work.


## Browser card-effect playtest
- Added `Playtest/effects.html` and its module `Playtest/effects.js`, linked from the phone playtest landing page.
- The page runs five repeatable browser scenarios against the actual modular duel-core handlers: Soul Servant, Magician's Rod, Dark Magical Circle's top-three search, Dark Magical Circle's summon trigger, and Magician's Navigation.
- The page displays PASS/FAIL and resulting hand, field, Graveyard, and Banished Zone state.
- The GitHub Pages workflow now accepts pushes from the dedicated `YUGIOH-REALISTIC-DUEL` branch so this branch's playtest can be deployed for manual phone testing.
- Browser execution on an Android device is still pending user-side verification; automated Node tests are not a substitute for that visual/manual test.


## Full metadata catalogue foundation (12.23)
- Added `Game/Data/tcg-catalogue-sync.js` with a full-response metadata importer, stable-ID deduplication, format/TCG banlist metadata fields, and sync timestamps.
- Added IndexedDB storage for local card metadata, name search, ID lookup, record counts, and sync metadata.
- The importer intentionally excludes card rules text, artwork, set images, and prices. It does not create executable effects.
- Added `tcg-local-catalogue-ui.js` to the Game Update card tab: full catalogue download/update, local offline search after a successful sync, and online search fallback before the first sync.
- Added tests for metadata normalization, Xyz/Link/Pendulum fields, duplicate IDs, missing format data, fetch errors, and sync behavior.
- The 12.23 launcher embeds the existing 12.20 game page and loads the TCG integration, local catalogue UI, and coverage panel from the same origin.
- Automated GitHub Actions core tests and JavaScript syntax checks passed for commit `1d3a6bcf2b1d25ecf0d2d21b6fe9d0b65963f82c`.
- A real browser full-catalogue sync and Android playtest have not yet been performed. The cache must be populated online once before offline search can work.
- GitHub Pages build/upload succeeded, but the deploy job failed twice. The job logs were not retrievable through the connected GitHub endpoint, so the deployment cause remains unconfirmed.
