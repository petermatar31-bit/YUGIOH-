/* YUGIOH REALISTIC DUEL — TCG coverage dashboard */
(function () {
  'use strict';
  const panel = document.getElementById('gameUpdateScreen');
  if (!panel || panel.dataset.tcgCoverageReady === '1') return;
  const tabBar = panel.querySelector('[data-tab="history"]')?.parentElement;
  const historyPane = panel.querySelector('[data-pane="history"]');
  if (!tabBar || !historyPane) return;
  panel.dataset.tcgCoverageReady = '1';
  const el = (tag, attrs = {}) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'text') node.textContent = value;
      else if (key === 'class') node.className = value;
      else node.setAttribute(key, value);
    }
    return node;
  };
  const pane = el('section', { class: 'game-update-pane', 'data-pane': 'coverage', hidden: '' });
  pane.innerHTML = `
    <h2 style="margin:0 0 8px;color:#ffe39a;font-size:18px">TCG IMPLEMENTATION COVERAGE</h2>
    <p style="margin:0 0 12px;color:#b8d9ec;font-size:12px">A transparent progress report. Catalogue records, coded effects and rules verification are tracked separately.</p>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-bottom:12px">
      <div style="padding:10px;border:1px solid #41698c;border-radius:9px;background:#041326"><b style="display:block;color:#ffe39a;font-size:22px">On demand</b><small style="color:#b8d9ec">Card catalogue</small></div>
      <div style="padding:10px;border:1px solid #41698c;border-radius:9px;background:#041326"><b style="display:block;color:#ffe39a;font-size:22px">4</b><small style="color:#b8d9ec">Prototype cards</small></div>
      <div style="padding:10px;border:1px solid #41698c;border-radius:9px;background:#041326"><b style="display:block;color:#ffe39a;font-size:22px">0</b><small style="color:#b8d9ec">Fully TCG-verified</small></div>
    </div>
    <div style="padding:11px;border:1px solid #41698c;border-radius:9px;background:#041326;margin-bottom:10px">
      <h3 style="margin:0 0 7px;color:#ffe39a;font-size:14px">Card-specific prototype work already in the rules core</h3>
      <ul style="margin:0;padding-left:18px;color:#e7f1ff;font-size:12px;line-height:1.7">
        <li>Soul Servant</li><li>Magician's Navigation</li><li>Magician's Rod</li><li>Dark Magical Circle</li>
      </ul>
      <p style="margin:8px 0 0;color:#ffcf83;font-size:11px">These are partial prototype handlers, not complete card implementations. Automatic trigger scheduling, full timing, interactions and official ruling verification remain outstanding.</p>
    </div>
    <div style="padding:11px;border:1px solid #41698c;border-radius:9px;background:#041326;margin-bottom:10px">
      <h3 style="margin:0 0 7px;color:#ffe39a;font-size:14px">What the current integration actually does</h3>
      <ul style="margin:0;padding-left:18px;color:#e7f1ff;font-size:12px;line-height:1.7">
        <li>Searches card records from an external community card-data API when requested.</li>
        <li>Loads TCG banlist metadata from that same external source when requested.</li>
        <li>Shows a short rules reference in the Game Update page.</li>
        <li>Includes a full metadata-sync pipeline and IndexedDB local cache; an actual full sync is still required before the catalogue is available offline.</li>
        <li>Does not make every card effect playable in a duel.</li>
      </ul>
    </div>
    <div id="tcgCoverageLocalStatus" style="padding:11px;border:1px solid #41698c;border-radius:9px;background:#041326;margin-bottom:10px;color:#b8d9ec;font-size:12px;line-height:1.6">Checking local catalogue cache…</div>
    <div style="padding:11px;border:1px solid #41698c;border-radius:9px;background:#041326">
      <h3 style="margin:0 0 7px;color:#ffe39a;font-size:14px">Authoritative references</h3>
      <p style="margin:0 0 7px;color:#b8d9ec;font-size:12px">Use official Konami sources to confirm rules and current list dates. The external catalogue provider is a convenience source, not an official Konami service.</p>
      <p style="margin:0;font-size:12px;line-height:1.8"><a href="https://www.yugioh-card.com/en/limited/" target="_blank" rel="noopener" style="color:#9feaff">Official TCG Forbidden &amp; Limited List</a><br><a href="https://www.yugioh-card.com/en/play/" target="_blank" rel="noopener" style="color:#9feaff">Official Yu-Gi-Oh! TCG rules and play resources</a><br><a href="https://db.ygoprodeck.com/api-guide/" target="_blank" rel="noopener" style="color:#9feaff">External card-data API documentation</a></p>
    </div>`;
  const button = el('button', { class: 'game-update-tab', 'data-tab': 'coverage', type: 'button', text: '▤ COVERAGE' });
  tabBar.append(button);
  historyPane.after(pane);
  const localStatus = pane.querySelector('#tcgCoverageLocalStatus');
  import('./Game/Data/tcg-catalogue-sync.js').then(module => {
    const store = module.createTcgCatalogueStore();
    return Promise.all([store.count(), store.getSyncInfo()]);
  }).then(([count, syncInfo]) => {
    localStatus.textContent = count
      ? 'Local metadata cache: ' + count + ' card records. Last successful sync: ' + (syncInfo?.syncedAt || 'unknown') + '. This is metadata only; no card effects are automatically playable.'
      : 'Local metadata cache: empty. Open TCG CARDS and use DOWNLOAD / UPDATE FULL CATALOGUE while online. The first complete sync has not yet been recorded.';
  }).catch(error => {
    localStatus.textContent = 'Local catalogue status unavailable: ' + error.message + '. Online search may still work.';
  });
  button.addEventListener('click', () => {
    panel.querySelectorAll('.game-update-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.tab === 'coverage'));
    panel.querySelectorAll('.game-update-pane').forEach(section => { section.hidden = section.dataset.pane !== 'coverage'; });
  });
})();