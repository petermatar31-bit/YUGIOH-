# Card Effect Engine

## Goal
Support a very large card pool through reusable, tested effect handlers and declarative card definitions. A card definition describes what it does; trusted engine code decides whether and how it can resolve.

## Non-negotiable rules
- Never execute arbitrary code supplied by card data.
- Validate activation timing, costs, targets, restrictions, and legal game state before changing state.
- Build chain links and resolve them in the correct order.
- Record state changes as auditable game events.
- Keep effect resolution deterministic for replays and future online matches.
- An effect marked placeholder or specified is not implemented. An effect is not verified until it passes tests.

## Effect pipeline
1. **Discover** — identify eligible effects in the current game state.
2. **Check timing** — confirm the current phase, event, and response window.
3. **Check conditions** — evaluate all required conditions.
4. **Pay costs** — validate and apply costs according to rules.
5. **Select targets** — offer only legal targets and revalidate them at resolution when required.
6. **Build chain** — create the chain link with its controller and activation context.
7. **Resolve** — run the registered handler in the rules core.
8. **Emit events** — update state and notify presentation/UI.
9. **Test/log** — record result and preserve enough detail for debugging and replay.

## Reusable handler families
The implementation should grow through generic, composable handlers such as:
- Draw and discard.
- Search and reveal.
- Add, send, return, or move cards between zones.
- Summon or special summon, subject to summon legality.
- Negate an activation, effect, summon, or attack where the exact rules allow it.
- Destroy, banish, or return cards.
- Change ATK/DEF or battle-related values.
- Change control or position.
- Apply temporary or continuous restrictions.
- Modify battle or damage calculations.
- Create tokens or other game objects.
- Replace an event with another legal result.
- Attach/detach materials for mechanics that use them.

These are handler families, not blanket interpretations. Each individual card effect must be translated precisely, including timing, conditions, costs, targets, duration, scope, and exceptions.

## Effect definition contract
See `Game/Data/effect.schema.json`. Card records refer to effect IDs. Effect definitions refer to registered handler IDs and typed parameters. The engine must reject unknown handlers and invalid parameters safely.

## Testing strategy
For each effect:
- Unit tests for conditions, costs, target legality, and state changes.
- Chain tests for response order and resolution.
- Negative tests for illegal activations.
- Interaction tests with other effects.
- Regression tests for previously fixed rulings.
- Deterministic replay tests.

Build a rules-interaction matrix for commonly interacting mechanics. Flag ambiguous or disputed rulings for manual review rather than guessing.

## Card-pool ingestion
The full card universe is the target, but ingestion and verification must happen in batches:
1. Establish a lawful, reliable source for card data and current text.
2. Normalize card metadata into the card schema.
3. Identify effects and split them into precise clauses.
4. Map clauses to existing handlers or mark a new handler requirement.
5. Implement missing handlers in trusted code.
6. Write tests for the card and important interactions.
7. Mark the card tested only after tests pass.

Do not copy artwork, card images, or other protected assets into the repository without permission. Card text and database rights must also be reviewed for the intended use and jurisdiction.

## Completion states
- `placeholder`: illustrative data only.
- `specified`: effect behavior documented but not coded.
- `implemented`: handler and card definition exist.
- `tested`: tests pass for the documented cases.
- `verified`: reviewed against an authoritative rules interpretation and regression suite.

A large card count is not evidence of complete rules support. Report coverage by cards and effects, with clear status.


## Activation validation hook
The modular duel core now supports trusted handler-specific activation checks through `registerActivationCheck(handlerId, check)`. These checks run before activation costs are paid and before the Chain Link is created. A failed check rejects activation without consuming the effect's once-per-turn allowance. The Dark Magical Circle summon-trigger prototype uses this hook to check its source, summon event, and target at activation; its resolution handler still revalidates the relevant game state.
