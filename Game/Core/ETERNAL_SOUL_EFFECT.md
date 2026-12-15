# Eternal Soul effect module

Implemented handler:
- `eternal_soul_special_summon_dark_magician`: on resolution, rechecks that the activating player's Eternal Soul remains face-up, validates a Dark Magician monster in that player's hand or Graveyard, checks for an open Main Monster Zone, and Special Summons it face-up in Attack Position. A summon event is recorded with the source zone and turn number.

Once-per-turn activation tracking is supplied by the shared effect engine through the effect definition's `once_per: "turn"` field.

Explicit limitations:
- This module does not yet implement Eternal Soul's continuous protection for Dark Magician.
- It does not yet implement the destruction of the controller's monsters when Eternal Soul leaves the field.
- It is a tested prototype handler, not a claim of complete official TCG rules coverage.
