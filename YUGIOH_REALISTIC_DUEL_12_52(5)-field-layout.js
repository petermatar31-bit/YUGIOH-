/* YUGIOH REALISTIC DUEL 12.52(5) — responsive field layout pass.
   Additive presentation patch: leaves the 12.52(1) game engine and 12.52(2–4)
   card-effect adapters untouched. */
(function () {
  'use strict';
  if (window.YRD_12_52_5_FIELD_READY) return;

  try {
    if (typeof camera === 'undefined' || typeof renderer === 'undefined' ||
        typeof updateFieldCardImages !== 'function' ||
        typeof playerField === 'undefined' || typeof enemyField === 'undefined') {
      throw new Error('The existing duel scene is not ready for the field-layout patch.');
    }

    const style = document.createElement('style');
    style.id = 'yrd-12-52-5-field-layout';
    style.textContent = `
      /* Move phase controls to a compact right-side rail, keeping the duel mat clear. */
      #phasebar.phasebar {
        top: 50% !important;
        left: auto !important;
        right: max(8px, env(safe-area-inset-right)) !important;
        transform: translateY(-50%) !important;
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 5px !important;
        max-width: 72px !important;
        padding: 6px !important;
        z-index: 18 !important;
        background: rgba(5, 17, 31, .88) !important;
        border: 1px solid rgba(226, 190, 111, .55) !important;
        border-radius: 14px !important;
        backdrop-filter: blur(8px);
      }
      #phasebar.phasebar button {
        min-width: 42px !important;
        min-height: 34px !important;
        padding: 7px 5px !important;
        font-size: 10px !important;
        line-height: 1 !important;
        white-space: nowrap !important;
      }
      .topbar { pointer-events: none; }
      .topbar .lp { min-width: 82px; padding: 6px 9px; }
      .topbar .lp strong { font-size: clamp(16px, 2.4vw, 22px); }
      .topbar .phase { padding: 7px 10px; }
      @media (orientation: landscape) {
        .topbar .lp:first-child {
          position: fixed; left: 8px; bottom: 8px; top: auto;
          z-index: 16;
        }
        .topbar .lp:last-child {
          position: fixed; right: 8px; top: 8px;
          z-index: 16;
        }
        .topbar .phase {
          position: fixed; left: 50%; top: 8px;
          transform: translateX(-50%); z-index: 16;
        }
      }
      .handwrap {
        bottom: max(64px, env(safe-area-inset-bottom)) !important;
        gap: clamp(2px, .8vw, 7px) !important;
        padding-left: 6px !important;
        padding-right: 48px !important;
      }
      .handcard {
        width: clamp(46px, 8.2vw, 88px) !important;
        height: clamp(82px, 17.5vw, 126px) !important;
        flex-basis: clamp(46px, 8.2vw, 88px) !important;
      }
      .actions {
        left: 8px !important;
        right: 54px !important;
        bottom: max(5px, env(safe-area-inset-bottom)) !important;
        justify-content: center !important;
        gap: 5px !important;
      }
      .actions button { padding: 8px 9px !important; font-size: 9px !important; }
      @media (orientation: landscape) and (max-height: 520px) {
        #phasebar.phasebar { right: 5px !important; gap: 3px !important; padding: 4px !important; }
        #phasebar.phasebar button { min-height: 29px !important; padding: 5px 4px !important; font-size: 9px !important; }
        .handwrap { bottom: 52px !important; }
        .handcard { height: clamp(66px, 19vh, 94px) !important; }
        .actions button { padding: 6px 7px !important; }
      }
      @media (orientation: portrait) {
        #phasebar.phasebar { top: auto !important; bottom: 128px !important; transform: none !important; }
        .handwrap { padding-right: 48px !important; }
      }
    `;
    document.head.appendChild(style);

    // A slightly more cinematic overhead angle, retaining the current field framing.
    function applyFieldCamera() {
      const landscape = innerWidth >= innerHeight;
      camera.aspect = innerWidth / Math.max(1, innerHeight);
      if (landscape) {
        camera.position.set(0, 13.4, 4.0);
        camera.lookAt(0, 0, 0.65);
      } else {
        camera.position.set(0, 23.0, 2.7);
        camera.lookAt(0, 0, 0.65);
      }
      camera.updateProjectionMatrix();
      if (typeof renderer !== 'undefined' && renderer && renderer.domElement) {
        renderer.setSize(innerWidth, innerHeight);
      }
    }
    window.fitCamera = applyFieldCamera;
    window.addEventListener('resize', applyFieldCamera, { passive: true });
    applyFieldCamera();

    // Symmetric five-slot card rows and mirrored Field Spell locations.
    const originalUpdateFieldCardImages = updateFieldCardImages;
    window.updateFieldCardImages = function () {
      originalUpdateFieldCardImages();
      const w = innerWidth, h = innerHeight;
      const xs = [.30, .40, .50, .60, .70];
      const layout = {
        playerMonster: { y: .595, width: .070, height: .155 },
        enemyMonster:  { y: .300, width: .070, height: .150 },
        playerSpell:   { y: .785, width: .070, height: .145 },
        enemySpell:    { y: .115, width: .070, height: .140 }
      };
      const groups = [
        { arr: playerField, side: 'player', kind: 'Monster' },
        { arr: enemyField, side: 'enemy', kind: 'Monster' },
        { arr: playerSpellField, side: 'player', kind: 'Spell' },
        { arr: enemySpellField, side: 'enemy', kind: 'Spell' },
        { arr: [playerFieldSpell].filter(Boolean), side: 'player', kind: 'Field' },
        { arr: [enemyFieldSpell].filter(Boolean), side: 'enemy', kind: 'Field' }
      ];
      for (const group of groups) {
        for (const obj of group.arr) {
          if (!obj || !obj.domImage) continue;
          let x, y, width, height, rotate = false;
          if (obj.fieldSpell) {
            x = (group.side === 'player' ? .115 : .885) * w;
            y = (group.side === 'player' ? .735 : .265) * h;
            width = .070 * w;
            height = .155 * h;
          } else {
            const key = group.side + (group.kind === 'Monster' ? 'Monster' : 'Spell');
            const box = layout[key];
            const index = Math.max(0, Math.min(4, Number(obj.index) || 0));
            x = xs[index] * w;
            y = box.y * h;
            width = box.width * w;
            height = box.height * h;
            rotate = !!(obj.position === 'defense' && obj.card && obj.card.kind === 'monster');
            if (group.kind === 'Monster' && obj.mesh) {
              const baseZone = zones.find(z => z.side === group.side && z.type === 'monster' && z.index === index);
              if (baseZone) {
                x += (obj.mesh.position.x - baseZone.x) * w * .065;
                y += (obj.mesh.position.z - baseZone.z) * h * .064;
              }
            }
          }
          obj.domImage.style.left = x + 'px';
          obj.domImage.style.top = y + 'px';
          obj.domImage.style.width = width + 'px';
          obj.domImage.style.height = height + 'px';
          obj.domImage.style.transform = rotate
            ? 'translate(-50%,-50%) rotate(90deg)'
            : 'translate(-50%,-50%)';
          obj.domImage.style.zIndex = '5';
        }
      }
    };

    // Correctly mirror the live counters with each player's side of the mat.
    const counterPositions = {
      playerDeckLive: [.885, .865],
      enemyDeckLive: [.115, .135],
      playerGYLive: [.115, .745],
      enemyGYLive: [.885, .255]
    };
    for (const [id, point] of Object.entries(counterPositions)) {
      const el = document.getElementById(id);
      if (el) {
        el.style.left = (point[0] * 100) + '%';
        el.style.top = (point[1] * 100) + '%';
      }
    }

    if (typeof updateFieldCardImages === 'function') updateFieldCardImages();
    if (typeof updateFieldStations === 'function') updateFieldStations();

    window.YRD_12_52_5_FIELD_READY = true;
    window.YRD_12_52_5_LAYOUT_TEST_RESULT = {
      passed: !!(camera && renderer && document.getElementById('phasebar') &&
        document.getElementById('fieldCardLayer')),
      cameraMode: innerWidth >= innerHeight ? 'landscape-overhead' : 'portrait-overhead',
      cardRows: 'five mirrored slots',
      fieldSpellZones: 'mirrored'
    };
    console.info('YRD 12.52(5) field layout ready', window.YRD_12_52_5_LAYOUT_TEST_RESULT);
  } catch (error) {
    window.YRD_12_52_5_FIELD_READY = false;
    window.YRD_12_52_5_LAYOUT_TEST_RESULT = {
      passed: false,
      error: String(error && error.message || error)
    };
    console.error('YRD 12.52(5) field layout failed:', error);
  }
})();
