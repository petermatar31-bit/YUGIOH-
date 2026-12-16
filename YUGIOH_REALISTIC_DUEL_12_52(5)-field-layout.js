/* YUGIOH REALISTIC DUEL 12.52(5) — field composition pass.
 * Runs after the protected 12.52(1) game and 12.52(2)-(4) effects.
 * This file changes presentation only: no duel rules, card effects, or game data.
 */
(function () {
 'use strict';
 try {
  const originalUpdateFieldCardImages = updateFieldCardImages;
  const layout = {
   playerXs: [.30, .40, .50, .60, .70],
   enemyXs:  [.30, .40, .50, .60, .70],
   rows: {
    enemyMonster: { y: .238, width: .067, height: .154 },
    enemySpell:   { y: .078, width: .067, height: .148 },
    playerMonster:{ y: .565, width: .067, height: .154 },
    playerSpell:  { y: .735, width: .067, height: .148 }
   },
   fieldSpell: { x: .893, y: .272, width: .075, height: .182 }
  };

  // A modestly lower, more cinematic viewing angle; keep the whole duel mat in frame.
  fitCamera = function () {
   camera.aspect = innerWidth / innerHeight;
   const landscape = innerWidth >= innerHeight;
   camera.position.set(0, landscape ? 13.4 : 23.0, landscape ? 3.15 : 3.6);
   camera.lookAt(0, 0, .75);
   camera.updateProjectionMatrix();
  };
  fitCamera();

  // Retain the original attachment and animation-offset behavior, then align both
  // five-zone rows to a shared centre line with equal spacing.
  updateFieldCardImages = function () {
   originalUpdateFieldCardImages();
   const w = innerWidth, h = innerHeight;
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
      x = layout.fieldSpell.x * w;
      y = layout.fieldSpell.y * h;
      width = layout.fieldSpell.width * w;
      height = layout.fieldSpell.height * h;
     } else {
      const row = layout.rows[group.side + (group.kind === 'Monster' ? 'Monster' : 'Spell')];
      const xs = group.side === 'player' ? layout.playerXs : layout.enemyXs;
      const index = Math.max(0, Math.min(4, Number(obj.index) || 0));
      x = xs[index] * w;
      y = row.y * h;
      width = row.width * w;
      height = row.height * h;
      rotate = !!(obj.position === 'defense' && obj.card.kind === 'monster');
      if (group.kind === 'Monster' && obj.mesh) {
       const baseZone = zones.find(v => v.side === group.side && v.type === 'monster' && v.index === index);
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
     obj.domImage.style.transform = rotate ? 'translate(-50%,-50%) rotate(90deg)' : 'translate(-50%,-50%)';
     obj.domImage.style.zIndex = '5';
    }
   }
  };

  updateFieldCardImages();
  window.YRD_12_52_5_FIELD_LAYOUT_RESULT = {
   passed: true,
   cameraAdjusted: true,
   fiveZoneRowsAligned: true,
   presentationOnly: true
  };
  console.info('YRD 12.52(5): field layout presentation applied.');
 } catch (error) {
  window.YRD_12_52_5_FIELD_LAYOUT_RESULT = {
   passed: false,
   error: String(error && error.message || error)
  };
  console.error('YRD 12.52(5): field layout failed.', error);
 }
})();
