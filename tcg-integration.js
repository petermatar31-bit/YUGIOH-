/* YUGIOH REALISTIC DUEL — TCG integration layer */
(function(){
'use strict';
const API='https://db.ygoprodeck.com/api/v7/cardinfo.php';
const panel=document.getElementById('gameUpdateScreen');
if(!panel || panel.dataset.tcgReady==='1') return;
panel.dataset.tcgReady='1';
const tabs=panel.querySelector('[data-tab="history"]')?.parentElement;
const historyPane=panel.querySelector('[data-pane="history"]');
if(!tabs || !historyPane) return;
const make=(tag,attrs={})=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>{if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else n.setAttribute(k,v)});return n;};
const cardsPane=make('section',{'class':'game-update-pane','data-pane':'cards',hidden:''});
cardsPane.innerHTML='<h2 style="margin:0 0 8px;color:#ffe39a;font-size:18px">TCG CARD DATABASE</h2><p style="margin:0 0 12px;color:#b8d9ec;font-size:12px">Search the card catalogue. Records load on demand from the external card-data service.</p><div style="display:flex;gap:7px;flex-wrap:wrap"><input id="tcgCardSearch" type="search" placeholder="Search card name…" style="flex:1;min-width:150px;padding:11px;border-radius:9px;border:1px solid #6cbce9;background:#041326;color:white"><button id="tcgCardSearchBtn" type="button" style="padding:10px 13px;border-radius:9px;border:1px solid #ffe4a0;background:#745523;color:white;font-weight:900">SEARCH</button></div><div id="tcgCardStatus" style="font-size:12px;color:#9feaff;padding:10px 0">Ready. Search by card name to load records.</div><div id="tcgCardResults" style="display:grid;gap:9px"></div>';
const rulesPane=make('section',{'class':'game-update-pane','data-pane':'rules',hidden:''});
rulesPane.innerHTML='<h2 style="margin:0 0 12px;color:#ffe39a;font-size:18px">TCG RULEBOOK</h2><p style="margin:0 0 10px;color:#b8d9ec;font-size:12px">Use the official Konami documents for authoritative wording and current tournament policy.</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><a href="https://www.yugioh-card.com/en/rulebook/" target="_blank" rel="noopener noreferrer" style="color:#ffe39a">Official Rulebook ↗</a><a href="https://www.yugioh-card.com/en/limited/" target="_blank" rel="noopener noreferrer" style="color:#ffe39a">Official Forbidden & Limited List ↗</a></div><div class="game-update-list"><div><b>Deck construction:</b> Main Deck 40–60 cards; Extra Deck up to 15; Side Deck up to 15. A card total across all Decks is subject to the current Forbidden & Limited List.</div><div><b>Opening setup:</b> Each player starts with 8000 LP and draws 5 cards. The player who goes first does not draw on their first Draw Phase and cannot conduct a Battle Phase on their first turn.</div><div><b>Turn order:</b> Draw Phase, Standby Phase, Main Phase 1, Battle Phase, Main Phase 2, End Phase.</div><div><b>Normal Summon/Set:</b> Normally once per turn. Tribute requirements depend on monster Level; card effects can change these procedures.</div><div><b>Special Summon:</b> Follow the summoning condition and procedure of the monster. Proper-summon requirements matter for later revival.</div><div><b>Chains:</b> Fast Effects can be chained when timing and conditions allow. Chains resolve backwards, from the last Chain Link to the first.</div><div><b>Spell Speed:</b> Spell Speed 1 effects generally cannot be chained to; Spell Speed 2 can respond to Spell Speed 1 or 2; Spell Speed 3 Counter Traps can respond to Spell Speed 1–3.</div><div><b>Battle and damage:</b> Attack targets, battle positions, damage calculation and Damage Step procedures follow TCG rules and applicable card text.</div><div><b>Winning:</b> A player normally wins when the opponent’s LP reach 0, the opponent must draw but cannot, or a card win condition is met.</div></div><p style="margin:12px 0 0;color:#ffdc91;font-size:12px">Reference summary only. Official Konami rules and card-specific rulings take precedence. Detailed edge cases still need encoding and testing in the duel engine.</p>';
const banPane=make('section',{'class':'game-update-pane','data-pane':'banlist',hidden:''});
banPane.innerHTML='<h2 style="margin:0 0 8px;color:#ffe39a;font-size:18px">TCG FORBIDDEN & LIMITED LIST</h2><p style="margin:0 0 10px;color:#b8d9ec;font-size:12px">Loads TCG status data available from the card-data service. This is not an official Konami certification. Always confirm the effective list date on the official page.</p><p style="margin:0 0 10px"><a href="https://www.yugioh-card.com/en/limited/" target="_blank" rel="noopener noreferrer" style="color:#ffe39a">Check Konami\\'s official current list ↗</a></p><button id="tcgBanRefresh" type="button" style="padding:10px 13px;border-radius:9px;border:1px solid #ffe4a0;background:#745523;color:white;font-weight:900">LOAD / REFRESH TCG LIST</button><div id="tcgBanStatus" style="font-size:12px;color:#9feaff;padding:10px 0">Not loaded yet.</div><div id="tcgBanResults" style="display:grid;gap:10px"></div>';
tabs.append(make('button',{'class':'game-update-tab','data-tab':'cards','type':'button','text':'▣ TCG CARDS'}));
tabs.append(make('button',{'class':'game-update-tab','data-tab':'rules','type':'button','text':'📖 TCG RULES'}));
tabs.append(make('button',{'class':'game-update-tab','data-tab':'effects','type':'button','text':'⚙ EFFECT ENGINE'}));
tabs.append(make('button',{'class':'game-update-tab','data-tab':'banlist','type':'button','text':'⛔ BANLIST'}));
const effectsPane=make('section',{'class':'game-update-pane','data-pane':'effects',hidden:''});
effectsPane.innerHTML='<h2 style="margin:0 0 10px;color:#ffe39a;font-size:18px">CARD EFFECT ENGINE</h2><p style="margin:0 0 12px;color:#b8d9ec;font-size:12px">Card records and playable effects are separate systems. The engine only executes trusted, tested handlers; card data cannot run scripts.</p><div class="game-update-list"><div><b>Registry foundation:</b> Added a safe effect registry, typed metadata normalizer, and automated tests.</div><div><b>Effect lifecycle:</b> Conditions, timing, costs, targets, chain placement, resolution, and interaction tests must be implemented for each effect.</div><div><b>Coverage status:</b> No claim of complete TCG effect coverage. A catalogue result is not a playable effect.</div><div><b>Existing prototypes:</b> A small number of Dark Magician-family handlers exist in the modular core; they are not a complete card suite or complete TCG rules implementation.</div></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px"><a href="https://github.com/petermatar31-bit/YUGIOH-/blob/YUGIOH-REALISTIC-DUEL/Game/Core/card-effect-registry.js" target="_blank" rel="noopener noreferrer" style="color:#ffe39a">Effect registry source ↗</a><a href="https://github.com/petermatar31-bit/YUGIOH-/blob/YUGIOH-REALISTIC-DUEL/docs/EFFECT_ENGINE.md" target="_blank" rel="noopener noreferrer" style="color:#ffe39a">Effect engine plan ↗</a></div>';
historyPane.after(cardsPane,rulesPane,effectsPane,banPane);
function activate(tab){panel.querySelectorAll('.game-update-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));panel.querySelectorAll('.game-update-pane').forEach(p=>p.hidden=p.dataset.pane!==tab);}
panel.querySelectorAll('.game-update-tab').forEach(b=>b.addEventListener('click',()=>activate(b.dataset.tab)));
const status=document.getElementById('tcgCardStatus'),results=document.getElementById('tcgCardResults');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderCards(list){
 results.replaceChildren();
 if(!list?.length){status.textContent='No matching cards found.';return;}
 status.textContent=list.length+' matching card record(s) loaded. Effect execution is tracked separately from catalogue data.';
 list.slice(0,30).forEach(c=>{
  const box=make('article');box.style.cssText='display:flex;gap:10px;padding:9px;border:1px solid #41698c;border-radius:10px;background:#041326;align-items:flex-start';
  const im=make('img',{src:c.card_images?.[0]?.image_url_small||c.card_images?.[0]?.image_url||'',alt:c.name||'Card'});im.style.cssText='width:76px;height:auto;object-fit:contain;border-radius:5px;background:#10233a';
  const info=make('div');info.style.cssText='min-width:0;flex:1;font-size:12px;line-height:1.45';
  const stats=[c.type,c.race,c.attribute,c.level!=null?'Level/Rank/Link: '+c.level:null,c.atk!=null?'ATK '+c.atk:null,c.def!=null?'DEF '+c.def:null].filter(Boolean).join(' · ');
  const ban=c.misc_info?.[0]?.banlist_info?.ban_tcg||'Not listed in returned TCG status';
  info.innerHTML='<b style="color:#ffe39a;font-size:14px">'+esc(c.name)+'</b><div style="color:#a9d5ed">'+esc(stats)+'</div><div style="color:#a9d5ed">TCG status: '+esc(ban)+'</div><div style="margin-top:5px;color:#ffcf83">Effect implementation: NOT IMPLEMENTED / NOT VERIFIED</div><div style="color:#9fb5c8">This catalogue record does not make its effect playable. Each effect needs an audited handler, legal timing/cost/target checks, and passing interaction tests.</div>';
  box.append(im,info);results.append(box);
 });
}
async function searchCards(){
 const q=document.getElementById('tcgCardSearch').value.trim();if(!q){status.textContent='Enter a card name first.';return;}
 status.textContent='Searching card database…';results.replaceChildren();
 try{const r=await fetch(API+'?fname='+encodeURIComponent(q));if(!r.ok)throw new Error('HTTP '+r.status);const data=await r.json();renderCards(data.data||[]);}
 catch(e){status.textContent='Could not load card data: '+e.message+'. Check your internet connection and try again.';}
}
document.getElementById('tcgCardSearchBtn').addEventListener('click',searchCards);
document.getElementById('tcgCardSearch').addEventListener('keydown',e=>{if(e.key==='Enter')searchCards();});
const banStatus=document.getElementById('tcgBanStatus'),banResults=document.getElementById('tcgBanResults');
async function loadBanlist(){
 banStatus.textContent='Loading TCG list…';banResults.replaceChildren();
 try{
  const r=await fetch(API+'?banlist=TCG&misc=yes');if(!r.ok)throw new Error('HTTP '+r.status);
  const data=await r.json(),groups={Forbidden:[],Limited:[],'Semi-Limited':[]};
  (data.data||[]).forEach(c=>{const info=c.misc_info?.find(x=>x.banlist_info?.ban_tcg)?.banlist_info;const v=info?.ban_tcg;if(groups[v])groups[v].push(c.name);});
  [['Forbidden','0 copies allowed'],['Limited','1 copy allowed'],['Semi-Limited','2 copies allowed']].forEach(([key,desc])=>{
   const names=groups[key].sort((a,b)=>a.localeCompare(b)),section=make('div');section.style.cssText='padding:10px;border:1px solid #41698c;border-radius:9px;background:#041326';
   const h=make('h3',{text:key+' — '+names.length+' cards'});h.style.cssText='margin:0 0 5px;color:#ffe39a;font-size:15px';
   const p=make('p',{text:desc});p.style.cssText='margin:0 0 8px;color:#a9d5ed;font-size:11px';
   const list=make('div',{text:names.length?names.join(' · '):'No entries returned'});list.style.cssText='font-size:11px;line-height:1.6;color:#e7f1ff;overflow-wrap:anywhere';
   section.append(h,p,list);banResults.append(section);
  });
  banStatus.textContent='Loaded '+(data.data||[]).length+' TCG-listed card records. Verify effective date and emergency updates against Konami before tournament play.';
 }catch(e){banStatus.textContent='Could not load banlist: '+e.message+'. Check your internet connection and try again.';}
}
document.getElementById('tcgBanRefresh').addEventListener('click',loadBanlist);
const notes=panel.querySelector('[data-pane="notes"] .game-update-list');
if(notes)notes.append(make('div',{text:'Added TCG card catalogue search, official rules/banlist references, live TCG banlist data, and an Effect Engine status panel. The safe effect registry is a foundation only; full card-by-card behavior remains unimplemented and unverified.'}));
})();