/* Local TCG catalogue search and sync for YUGIOH REALISTIC DUEL. */
(function () {
  'use strict';
  const panel = document.getElementById('gameUpdateScreen');
  if (!panel || panel.dataset.tcgLocalCatalogueReady === '1') return;
  const cardsPane = panel.querySelector('[data-pane="cards"]');
  const searchInput = document.getElementById('tcgCardSearch');
  const searchButton = document.getElementById('tcgCardSearchBtn');
  const status = document.getElementById('tcgCardStatus');
  const results = document.getElementById('tcgCardResults');
  if (!cardsPane || !searchInput || !searchButton || !status || !results) return;
  panel.dataset.tcgLocalCatalogueReady = '1';

  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0';
  const syncButton = document.createElement('button');
  syncButton.type = 'button';
  syncButton.textContent = 'DOWNLOAD / UPDATE FULL CATALOGUE';
  syncButton.style.cssText = 'padding:10px 12px;border-radius:9px;border:1px solid #8de3bd;background:#174b3d;color:#fff;font-weight:900';
  const localStatus = document.createElement('div');
  localStatus.id = 'tcgLocalCatalogueStatus';
  localStatus.style.cssText = 'font-size:11px;line-height:1.5;color:#a9d5ed;margin:5px 0 9px';
  controls.append(syncButton);
  const searchControls = searchButton.parentElement;
  searchControls?.after(controls, localStatus);

  let store = null;
  let catalogue = null;
  let ready = false;
  let syncing = false;

  function renderCards(cards, message) {
    results.replaceChildren();
    if (!cards.length) {
      status.textContent = message || 'No matching cards found.';
      return;
    }
    status.textContent = message || (cards.length + ' card record(s) found. Effect execution is tracked separately.');
    for (const card of cards.slice(0, 30)) {
      const article = document.createElement('article');
      article.style.cssText = 'padding:10px;border:1px solid #41698c;border-radius:10px;background:#041326;font-size:12px;line-height:1.5';
      const title = document.createElement('b');
      title.textContent = card.name;
      title.style.cssText = 'display:block;color:#ffe39a;font-size:14px;margin-bottom:3px';
      const type = document.createElement('div');
      type.style.color = '#a9d5ed';
      type.textContent = [card.cardType || card.type, card.race, card.attribute].filter(Boolean).join(' · ');
      const level = card.rank != null ? 'Rank ' + card.rank :
        card.linkRating != null ? 'Link ' + card.linkRating :
        card.level != null ? 'Level ' + card.level : '';
      const stats = document.createElement('div');
      stats.style.color = '#a9d5ed';
      stats.textContent = [level, card.attack != null ? 'ATK ' + card.attack : null,
        card.defense != null ? 'DEF ' + card.defense : null,
        card.pendulumScale != null ? 'Scale ' + card.pendulumScale : null].filter(Boolean).join(' · ');
      const format = document.createElement('div');
      format.style.color = '#a9d5ed';
      format.textContent = 'Formats: ' + (card.formats?.length ? card.formats.join(', ').toUpperCase() : 'Not specified by source') +
        ' · TCG status: ' + (card.tcgBanStatus || 'Not supplied');
      const effect = document.createElement('div');
      effect.style.cssText = 'margin-top:5px;color:#ffcf83';
      effect.textContent = 'Effect implementation: NOT IMPLEMENTED / NOT VERIFIED';
      const note = document.createElement('div');
      note.style.color = '#9fb5c8';
      note.textContent = 'Metadata record only. This does not make the card effect playable.';
      article.append(title, type, stats, format, effect, note);
      results.append(article);
    }
  }

  async function initialize() {
    try {
      catalogue = await import('./Game/Data/tcg-catalogue-sync.js');
      store = catalogue.createTcgCatalogueStore();
      const count = await store.count();
      const syncInfo = await store.getSyncInfo();
      ready = true;
      localStatus.textContent = count
        ? 'Local catalogue: ' + count + ' records · Last sync: ' + (syncInfo?.syncedAt || 'unknown') + '. Search works offline.'
        : 'No local catalogue yet. Download the full catalogue once while online to enable offline search.';
    } catch (error) {
      ready = false;
      localStatus.textContent = 'Local catalogue storage unavailable: ' + error.message + '. Online card search remains available.';
    }
  }

  async function searchCards() {
    const query = searchInput.value.trim();
    if (!query) {
      status.textContent = 'Enter a card name first.';
      return;
    }
    status.textContent = 'Searching card catalogue…';
    results.replaceChildren();
    if (!ready) await initialize();
    try {
      if (ready) {
        const count = await store.count();
        if (count > 0) {
          const matches = await store.search(query, 30);
          renderCards(matches, matches.length
            ? matches.length + ' local catalogue match(es).'
            : 'No local matches. The local catalogue is synced; check the spelling or refresh the catalogue.');
          return;
        }
      }
      const response = await fetch('https://db.ygoprodeck.com/api/v7/cardinfo.php?misc=yes&fname=' + encodeURIComponent(query));
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const payload = await response.json();
      const normalized = catalogue
        ? catalogue.normalizeTcgCatalogue(payload.data || []).cards
        : (payload.data || []).map((card) => ({
            id: String(card.id), name: card.name, cardType: card.type, race: card.race,
            attribute: card.attribute, level: card.level, attack: card.atk, defense: card.def,
            formats: [], tcgBanStatus: null,
          }));
      renderCards(normalized, normalized.length
        ? normalized.length + ' online catalogue match(es). Download the full catalogue for offline search.'
        : 'No matching cards found.');
    } catch (error) {
      status.textContent = 'Could not search card catalogue: ' + error.message + '. Check your connection and try again.';
    }
  }

  async function syncCatalogue() {
    if (syncing) return;
    syncing = true;
    syncButton.disabled = true;
    syncButton.textContent = 'DOWNLOADING FULL CATALOGUE…';
    localStatus.textContent = 'Fetching and saving the complete provider response. Keep this page open until it finishes.';
    try {
      if (!catalogue || !store) {
        catalogue = await import('./Game/Data/tcg-catalogue-sync.js');
        store = catalogue.createTcgCatalogueStore();
      }
      const result = await catalogue.syncTcgCatalogue({ store });
      ready = true;
      localStatus.textContent = 'Saved ' + result.stored.stored + ' unique card metadata records · Synced: ' +
        result.syncInfo.syncedAt + ' · TCG format flags: ' + result.summary.tcgFormatListed +
        '. Effect coverage remains unchanged.';
      if (searchInput.value.trim()) await searchCards();
    } catch (error) {
      localStatus.textContent = 'Catalogue sync failed: ' + error.message + '. Existing cached records, if any, were not intentionally cleared.';
    } finally {
      syncing = false;
      syncButton.disabled = false;
      syncButton.textContent = 'DOWNLOAD / UPDATE FULL CATALOGUE';
    }
  }

  searchButton.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    searchCards();
  }, true);
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopImmediatePropagation();
      searchCards();
    }
  }, true);
  syncButton.addEventListener('click', syncCatalogue);
  initialize();
})();
