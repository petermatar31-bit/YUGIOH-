import test from "node:test";
import assert from "node:assert/strict";
import {
  fetchAllTcgMetadata,
  normalizeTcgCatalogue,
  normalizeTcgCatalogueRecord,
  syncTcgCatalogue,
} from "./tcg-catalogue-sync.js";

const sample = (overrides = {}) => ({
  id: 46986414,
  name: "Dark Magician",
  type: "Normal Monster",
  frameType: "normal",
  race: "Spellcaster",
  attribute: "DARK",
  level: 7,
  atk: 2500,
  def: 2100,
  misc_info: [{ formats: ["tcg", "ocg"], banlist_info: { ban_tcg: "Unlimited" } }],
  desc: "This card text must not enter the metadata cache.",
  card_images: [{ image_url: "https://example.invalid/art.jpg" }],
  ...overrides,
});

test("normalizes TCG card metadata and excludes card text and artwork", () => {
  const card = normalizeTcgCatalogueRecord(sample());
  assert.equal(card.id, "46986414");
  assert.equal(card.name, "Dark Magician");
  assert.equal(card.cardCategory, "monster");
  assert.equal(card.tcgFormatListed, true);
  assert.equal(card.tcgBanStatus, "Unlimited");
  assert.equal(card.metadataOnly, true);
  assert.equal("desc" in card, false);
  assert.equal("card_images" in card, false);
});

test("keeps Xyz, Link and Pendulum metadata distinct", () => {
  const xyz = normalizeTcgCatalogueRecord(sample({
    id: 1, name: "Xyz Example", type: "XYZ Monster", frameType: "xyz", level: 4,
    linkval: 2, scale: 8,
  }));
  assert.equal(xyz.rank, 4);
  assert.equal(xyz.linkRating, null);
  assert.equal(xyz.pendulumScale, null);
  assert.equal(xyz.isExtraDeckMonster, true);

  const link = normalizeTcgCatalogueRecord(sample({
    id: 2, name: "Link Example", type: "Link Monster", frameType: "link",
    level: undefined, linkval: 3, linkmarkers: ["Top", "Bottom-Left"],
  }));
  assert.equal(link.linkRating, 3);
  assert.deepEqual(link.linkMarkers, ["Top", "Bottom-Left"]);

  const pendulum = normalizeTcgCatalogueRecord(sample({
    id: 3, name: "Pendulum Example", type: "Pendulum Effect Monster",
    frameType: "effect_pendulum", scale: 7,
  }));
  assert.equal(pendulum.isPendulum, true);
  assert.equal(pendulum.pendulumScale, 7);
});

test("catalogue normalization sorts and deduplicates by stable card ID", () => {
  const result = normalizeTcgCatalogue([
    sample({ id: 2, name: "Zeta" }),
    sample({ id: 1, name: "Alpha" }),
    sample({ id: 2, name: "Zeta duplicate" }),
  ]);
  assert.deepEqual(result.cards.map((card) => card.id), ["1", "2"]);
  assert.equal(result.summary.providerRecords, 3);
  assert.equal(result.summary.uniqueRecords, 2);
  assert.equal(result.summary.duplicateRecords, 1);
  assert.equal(result.summary.tcgFormatListed, 3 === 0 ? 0 : 2);
  assert.equal(result.summary.effectsVerified, 0);
});

test("unknown provider format data is not falsely labelled TCG", () => {
  const card = normalizeTcgCatalogueRecord(sample({ misc_info: [] }));
  assert.deepEqual(card.formats, []);
  assert.equal(card.tcgFormatListed, false);
  assert.equal(card.tcgBanStatus, null);
});

test("full catalogue fetch requests misc metadata and records a sync timestamp", async () => {
  let requestedUrl = "";
  const result = await fetchAllTcgMetadata({
    apiUrl: "https://catalogue.example.test/cards",
    fetchImpl: async (url) => {
      requestedUrl = url;
      return { ok: true, json: async () => ({ data: [sample()] }) };
    },
    now: () => "2026-12-15T12:00:00.000Z",
  });
  assert.match(requestedUrl, /misc=yes/);
  assert.equal(result.cards.length, 1);
  assert.equal(result.syncInfo.syncedAt, "2026-12-15T12:00:00.000Z");
  assert.equal(result.syncInfo.metadataOnly, true);
});

test("catalogue fetch rejects HTTP and malformed provider responses", async () => {
  await assert.rejects(fetchAllTcgMetadata({
    fetchImpl: async () => ({ ok: false, status: 503 }),
  }), /HTTP 503/);
  await assert.rejects(fetchAllTcgMetadata({
    fetchImpl: async () => ({ ok: true, json: async () => ({ data: {} }) }),
  }), /unexpected response/);
});

test("sync stores the normalized full response without promoting effect coverage", async () => {
  let saved = null;
  const store = {
    async replaceAll(cards, syncInfo) {
      saved = { cards, syncInfo };
      return { stored: cards.length, syncedAt: syncInfo.syncedAt };
    },
  };
  const result = await syncTcgCatalogue({
    store,
    fetchImpl: async () => ({ ok: true, json: async () => ({ data: [sample()] }) }),
    now: () => "2026-12-15T12:00:00.000Z",
  });
  assert.equal(saved.cards.length, 1);
  assert.equal(result.stored.stored, 1);
  assert.equal(result.summary.effectsImplemented, 0);
  assert.equal(result.summary.effectsVerified, 0);
});
