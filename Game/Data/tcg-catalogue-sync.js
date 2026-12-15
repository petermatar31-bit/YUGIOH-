import { normalizeCardMetadata } from "../Core/card-effect-registry.js";

export const TCG_CATALOGUE_API = "https://db.ygoprodeck.com/api/v7/cardinfo.php";
export const TCG_CATALOGUE_DB = "yugioh-realistic-duel-tcg-catalogue";
export const TCG_CATALOGUE_DB_VERSION = 1;
export const TCG_CATALOGUE_SOURCE = "YGOPRODeck community card database";

function firstMisc(record) {
  return Array.isArray(record.misc_info) ? record.misc_info[0] ?? {} : {};
}

/**
 * Keep factual catalogue metadata only. Card text, artwork, set images and prices
 * are deliberately not copied into the local cache. Effects remain separately
 * authored, reviewed and implemented by trusted rules code.
 */
export function normalizeTcgCatalogueRecord(record) {
  const base = normalizeCardMetadata(record);
  const misc = firstMisc(record);
  const formats = Array.isArray(misc.formats)
    ? [...new Set(misc.formats.filter((value) => typeof value === "string").map((value) => value.toLowerCase()))]
    : [];
  const banStatus = misc.banlist_info?.ban_tcg;
  return {
    ...base,
    formats,
    tcgFormatListed: formats.includes("tcg"),
    tcgBanStatus: typeof banStatus === "string" ? banStatus : null,
    catalogueSource: TCG_CATALOGUE_SOURCE,
    metadataOnly: true,
  };
}

export function normalizeTcgCatalogue(records) {
  if (!Array.isArray(records)) throw new TypeError("Catalogue response must contain a data array.");
  const seen = new Set();
  const cards = [];
  for (const record of records) {
    const card = normalizeTcgCatalogueRecord(record);
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    cards.push(card);
  }
  cards.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  return {
    cards,
    summary: {
      providerRecords: records.length,
      uniqueRecords: cards.length,
      duplicateRecords: records.length - cards.length,
      tcgFormatListed: cards.filter((card) => card.tcgFormatListed).length,
      formatUnspecified: cards.filter((card) => card.formats.length === 0).length,
      effectsImplemented: 0,
      effectsTested: 0,
      effectsVerified: 0,
    },
  };
}

export async function fetchAllTcgMetadata({
  fetchImpl = globalThis.fetch,
  apiUrl = TCG_CATALOGUE_API,
  signal,
  now = () => new Date().toISOString(),
} = {}) {
  if (typeof fetchImpl !== "function") throw new Error("A Fetch-compatible function is required.");
  const url = new URL(apiUrl);
  url.searchParams.set("misc", "yes");
  const response = await fetchImpl(url.toString(), { method: "GET", signal });
  if (!response?.ok) throw new Error("Card catalogue request failed: HTTP " + (response?.status ?? "unknown"));
  const payload = await response.json();
  if (!payload || !Array.isArray(payload.data)) {
    throw new Error("Card catalogue provider returned an unexpected response.");
  }
  const normalized = normalizeTcgCatalogue(payload.data);
  return {
    ...normalized,
    syncInfo: {
      source: TCG_CATALOGUE_SOURCE,
      sourceUrl: TCG_CATALOGUE_API,
      syncedAt: now(),
      providerRecords: normalized.summary.providerRecords,
      uniqueRecords: normalized.summary.uniqueRecords,
      metadataOnly: true,
    },
  };
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed."));
  });
}

function transactionResult(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB transaction failed."));
    transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB transaction aborted."));
  });
}

export function createTcgCatalogueStore({
  indexedDBImpl = globalThis.indexedDB,
  dbName = TCG_CATALOGUE_DB,
} = {}) {
  if (!indexedDBImpl) throw new Error("IndexedDB is unavailable in this browser.");
  let databasePromise;

  function database() {
    if (!databasePromise) {
      databasePromise = new Promise((resolve, reject) => {
        const request = indexedDBImpl.open(dbName, TCG_CATALOGUE_DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains("cards")) {
            const cards = db.createObjectStore("cards", { keyPath: "id" });
            cards.createIndex("name", "name", { unique: false });
          }
          if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("Could not open card catalogue storage."));
        request.onblocked = () => reject(new Error("Card catalogue storage upgrade is blocked by another open tab."));
      });
    }
    return databasePromise;
  }

  return {
    async replaceAll(cards, syncInfo) {
      if (!Array.isArray(cards) || !syncInfo || typeof syncInfo.syncedAt !== "string") {
        throw new TypeError("A card array and sync metadata are required.");
      }
      const db = await database();
      const tx = db.transaction(["cards", "meta"], "readwrite");
      const done = transactionResult(tx);
      const cardStore = tx.objectStore("cards");
      const metaStore = tx.objectStore("meta");
      cardStore.clear();
      for (const card of cards) cardStore.put(card);
      metaStore.put({ key: "syncInfo", ...syncInfo });
      await done;
      return { stored: cards.length, syncedAt: syncInfo.syncedAt };
    },

    async search(query, limit = 50) {
      const needle = String(query ?? "").trim().toLocaleLowerCase();
      if (!needle) return [];
      const db = await database();
      const tx = db.transaction("cards", "readonly");
      const done = transactionResult(tx);
      const records = await requestResult(tx.objectStore("cards").getAll());
      await done;
      return records.filter((card) => card.name.toLocaleLowerCase().includes(needle)).slice(0, Math.max(1, limit));
    },

    async getById(id) {
      const db = await database();
      const tx = db.transaction("cards", "readonly");
      const done = transactionResult(tx);
      const record = await requestResult(tx.objectStore("cards").get(String(id)));
      await done;
      return record ?? null;
    },

    async count() {
      const db = await database();
      const tx = db.transaction("cards", "readonly");
      const done = transactionResult(tx);
      const count = await requestResult(tx.objectStore("cards").count());
      await done;
      return count;
    },

    async getSyncInfo() {
      const db = await database();
      const tx = db.transaction("meta", "readonly");
      const done = transactionResult(tx);
      const record = await requestResult(tx.objectStore("meta").get("syncInfo"));
      await done;
      if (!record) return null;
      const { key, ...syncInfo } = record;
      return syncInfo;
    },
  };
}

export async function syncTcgCatalogue({ store, fetchImpl, apiUrl, signal, now } = {}) {
  if (!store || typeof store.replaceAll !== "function") {
    throw new TypeError("A catalogue store with replaceAll() is required.");
  }
  const result = await fetchAllTcgMetadata({ fetchImpl, apiUrl, signal, now });
  const stored = await store.replaceAll(result.cards, result.syncInfo);
  return { ...result, stored };
}
