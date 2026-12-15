# TCG Catalogue Foundation

Branch: `YUGIOH-REALISTIC-DUEL`

## Purpose

Build a searchable, device-local catalogue of factual card metadata while keeping card effects in the separately audited rules engine. A catalogue record is not a playable effect and does not establish official TCG legality.

## First implementation slice

- `Game/Data/tcg-catalogue-sync.js` fetches the provider's full card response (`misc=yes`), normalizes records using the existing metadata normalizer, deduplicates by stable card ID, and sorts by name.
- The normalizer preserves card identity, category/type, race, attribute, Level/Rank, Link Rating/Markers, Pendulum scale, ATK/DEF, archetype, format flags, and returned TCG banlist status.
- `createTcgCatalogueStore()` stores metadata and sync information in browser IndexedDB, supports name search and ID lookup, and replaces the cache atomically in one read/write transaction.
- The importer deliberately excludes card effect text, artwork, set imagery, and pricing. It never turns provider data into executable code.
- Provider format information is retained as evidence. Missing format data remains unknown; it is not silently treated as TCG.
- Effect implementation counters remain zero until trusted handlers and their tests are separately delivered.

## Current limitations

1. This is an importer and local-storage foundation, not a bundled offline card database yet. The first full sync requires a network connection and a successful provider response.
2. The source is a community catalogue API, not Konami's official card database. Confirm the provider's current terms, attribution requirements, API availability, completeness, and redistribution permissions before publishing or bundling its data.
3. TCG format flags and banlist metadata returned by the provider must be checked against the effective official Konami list before tournament use.
4. The existing legacy game's search panel is not yet wired to this IndexedDB catalogue. That integration is a separate step after validating the importer and browser storage.
5. Card rules text, official rulings, and executable effects remain separate work. No effect is marked implemented, tested, or verified by importing metadata.

## Validation

Run `npm test` with Node.js 18 or newer. The tests cover metadata normalization, Extra Deck/Pendulum field separation, stable-ID deduplication, missing format data, fetch errors, sync timestamps, and the rule that catalogue sync cannot increase effect coverage.

## Next steps

1. Verify the provider terms and the shape/completeness of its current full response.
2. Run a full browser sync and record actual provider record counts and sync date.
3. Connect the Game Update card search panel to IndexedDB, with a clear online refresh action and cached offline search.
4. Add pagination/virtualization for large result sets and a visible source/update timestamp.
5. Add an independently sourced, date-stamped official TCG banlist validation process.
6. Continue card-effect implementation only in reviewed, test-backed batches.
