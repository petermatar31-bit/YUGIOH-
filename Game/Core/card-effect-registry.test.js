import test from "node:test";
import assert from "node:assert/strict";
import { createCardEffectRegistry, normalizeCardMetadata } from "./card-effect-registry.js";

const effect = (overrides = {}) => ({
  id: "draw_effect",
  category: "ignition",
  timing: ["MAIN1"],
  operation: { handler_id: "draw_cards", parameters: { count: 1 } },
  once_per: "turn",
  implementation_status: "tested",
  ...overrides,
});

test("effect definitions remain inert until a trusted handler is registered", () => {
  const registry = createCardEffectRegistry();
  registry.registerEffect("card_1", effect());
  assert.deepEqual(registry.canExecute("card_1", "draw_effect", { phase: "MAIN1" }),
    { ok: false, reason: "handler_not_registered" });
});

test("only tested or verified effects with trusted handlers can execute", () => {
  const registry = createCardEffectRegistry();
  let calls = 0;
  registry.registerHandler("draw_cards", ({ parameters }) => {
    calls += parameters.count;
    return calls;
  });
  registry.registerEffect("card_1", effect({ implementation_status: "implemented" }));
  assert.equal(registry.canExecute("card_1", "draw_effect", { phase: "MAIN1" }).reason,
    "effect_not_tested");
  registry.registerEffect("card_2", effect({ id: "tested_draw" }));
  assert.equal(registry.execute("card_2", "tested_draw", { phase: "MAIN1" }), 1);
});

test("phase restrictions are checked before execution", () => {
  const registry = createCardEffectRegistry();
  registry.registerHandler("draw_cards", () => "resolved");
  registry.registerEffect("card_1", effect());
  assert.equal(registry.canExecute("card_1", "draw_effect", { phase: "BATTLE" }).reason,
    "wrong_timing");
});

test("coverage distinguishes registered effects from effects with handlers", () => {
  const registry = createCardEffectRegistry();
  registry.registerEffect("card_1", effect());
  registry.registerEffect("card_1", effect({ id: "future", implementation_status: "specified" }));
  assert.deepEqual(registry.getCoverage("card_1"), {
    cardId: "card_1",
    effectCount: 2,
    counts: { placeholder: 0, specified: 1, implemented: 0, tested: 1, verified: 0 },
    playableEffectCount: 0,
    missingHandlerCount: 2,
  });
});

test("metadata normalization excludes rules text and artwork", () => {
  const card = normalizeCardMetadata({
    id: 46986414, name: "Dark Magician", type: "Normal Monster", frameType: "normal",
    race: "Spellcaster", attribute: "DARK", level: 7, atk: 2500, def: 2100,
    desc: "rules text must not be copied", card_images: [{ image_url: "art" }],
  });
  assert.equal(card.id, "46986414");
  assert.equal(card.effectImplementation, "not_implemented");
  assert.equal("desc" in card, false);
  assert.equal("card_images" in card, false);
});


test("metadata normalizer classifies Xyz, Link, and Pendulum data without mixing fields", () => {
  const xyz = normalizeCardMetadata({
    id: 1, name: "Xyz Test", type: "XYZ Monster", frameType: "xyz",
    level: 4, linkval: 2, scale: 8, atk: 2000, def: 1500,
  });
  assert.equal(xyz.cardCategory, "monster");
  assert.equal(xyz.rank, 4);
  assert.equal(xyz.linkRating, null);
  assert.equal(xyz.pendulumScale, null);
  assert.equal(xyz.isExtraDeckMonster, true);

  const link = normalizeCardMetadata({
    id: 2, name: "Link Test", type: "Link Monster", frame_type: "link",
    level: 3, linkval: 3, linkmarkers: ["Top", "Bottom-Left", 7],
  });
  assert.equal(link.rank, null);
  assert.equal(link.linkRating, 3);
  assert.deepEqual(link.linkMarkers, ["Top", "Bottom-Left"]);
  assert.equal(link.isExtraDeckMonster, true);

  const pendulum = normalizeCardMetadata({
    id: 3, name: "Pendulum Test", type: "Pendulum Effect Monster",
    frameType: "effect_pendulum", level: 4, scale: 7,
  });
  assert.equal(pendulum.isPendulum, true);
  assert.equal(pendulum.pendulumScale, 7);
});

test("metadata normalizer identifies Spell and Trap categories and rejects blank identity", () => {
  assert.equal(normalizeCardMetadata({ id: 4, name: "Spell", type: "Spell Card" }).cardCategory, "spell");
  assert.equal(normalizeCardMetadata({ id: 5, name: "Trap", type: "Trap Card" }).cardCategory, "trap");
  assert.throws(() => normalizeCardMetadata({ id: 6, name: " " }), /ID and name/);
});
