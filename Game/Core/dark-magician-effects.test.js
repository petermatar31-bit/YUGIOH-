import test from "node:test";
import assert from "node:assert/strict";
import { createDuelState, createEffectRegistry, activateEffect, resolveChain, advanceTurn } from "./duel-core.js";
import { countSoulServantNames, registerDarkMagicianEffects } from "./dark-magician-effects.js";
import { normalSummon } from "./summon-core.js";

function stateWithSoulServant() {
  return createDuelState({ players: [
    { id:"p1", deck:[{id:"d1"},{id:"d2"},{id:"d3"},{id:"d4"}], graveyard:[{id:"ss",name:"Soul Servant",type:"spell"}], field:[{id:"dm",name:"Dark Magician",type:"monster"},{id:"hidden",name:"Dark Magician Girl",type:"monster",faceDown:true}] },
    { id:"p2", graveyard:[{id:"girl",name:"Dark Magician Girl",type:"monster"},{id:"mahad",name:"Palladium Oracle Mahad",type:"monster"},{id:"other",name:"Blue-Eyes White Dragon",type:"monster"}], field:[{id:"mana",name:"Palladium Oracle Mana",type:"monster"}] }
  ], turnPlayerId:"p1", phase:"MAIN1" });
}
function registry(){const r=createEffectRegistry();registerDarkMagicianEffects(r);return r;}
const soul={id:"soul_servant_gy",category:"ignition",timing:["MAIN1","MAIN2"],once_per:"turn",operation:{handler_id:"soul_servant_gy_draw"}};

test("Soul Servant counts distinct qualifying names across both fields and Graveyards",()=>assert.deepEqual([...countSoulServantNames(stateWithSoulServant())].sort(),["Dark Magician","Dark Magician Girl","Palladium Oracle Mahad","Palladium Oracle Mana"]));
test("Soul Servant pays its banish cost on activation, then draws at resolution",()=>{const s=stateWithSoulServant(),r=registry();activateEffect(s,r,{effect:soul,controllerId:"p1",sourceCardId:"ss"});assert.equal(s.players[0].graveyard.some(c=>c.id==="ss"),false);assert.equal(s.players[0].banished[0].id,"ss");const [x]=resolveChain(s,r);assert.equal(x.result.drawCount,4);assert.deepEqual(x.result.drawnCardIds,["d1","d2","d3","d4"]);});
test("Soul Servant activation is rejected if it is not in the controller's Graveyard",()=>{const s=stateWithSoulServant(),r=registry();s.players[0].graveyard=[];assert.throws(()=>activateEffect(s,r,{effect:soul,controllerId:"p1",sourceCardId:"ss"}),/must be in its controller's Graveyard/);assert.equal(s.usedEffectsThisTurn.length,0);});
test("Soul Servant excludes face-down field monsters and non-monsters",()=>{const s=stateWithSoulServant();s.players[0].field=[{id:"h",name:"Dark Magician Girl",type:"monster",faceDown:true},{id:"sp",name:"Dark Magician",type:"spell"}];s.players[1].field=[];s.players[1].graveyard=[];assert.equal(countSoulServantNames(s).size,0);});
test("Soul Servant draws as many as remain if Deck has fewer cards than the count",()=>{const s=stateWithSoulServant(),r=registry();s.players[0].deck=[{id:"only"}];activateEffect(s,r,{effect:soul,controllerId:"p1",sourceCardId:"ss"});const [x]=resolveChain(s,r);assert.equal(x.result.drawCount,1);assert.deepEqual(x.result.drawnCardIds,["only"]);});

test("Eternal Soul Special Summons Dark Magician from the hand",()=>{
  const s=createDuelState({players:[
    {id:"p1",hand:[{id:"dm-hand",name:"Dark Magician",type:"monster",level:7}],field:[{id:"eternal",name:"Eternal Soul",type:"trap",face_up:true,zone:"spell_trap_1"}]},
    {id:"p2"}
  ],turnPlayerId:"p1",phase:"BATTLE"});
  const r=registry();
  const effect={id:"eternal_soul_once_per_turn",once_per:"turn",operation:{handler_id:"eternal_soul_special_summon_dark_magician",parameters:{selectedCardId:"dm-hand",fromZone:"hand"}}};
  activateEffect(s,r,{effect,controllerId:"p1",sourceCardId:"eternal"});
  const [resolved]=resolveChain(s,r);
  assert.equal(resolved.result.summonedCardId,"dm-hand");
  assert.equal(s.players[0].hand.length,0);
  assert.equal(s.players[0].field.find(card=>card.id==="dm-hand").zone,"monster_1");
  assert.equal(s.eventLog.at(-2).summonType,"SPECIAL_SUMMON");
});

test("Eternal Soul Special Summons Dark Magician from the Graveyard",()=>{
  const s=createDuelState({players:[
    {id:"p1",graveyard:[{id:"dm-gy",name:"Dark Magician",card_type:"monster"}],field:[{id:"eternal",name:"Eternal Soul",card_type:"trap",face_up:true,zone:"spell_trap_1"}]},
    {id:"p2"}
  ],turnPlayerId:"p2",phase:"MAIN1"});
  const r=registry();
  const effect={id:"eternal_soul_once_per_turn",once_per:"turn",operation:{handler_id:"eternal_soul_special_summon_dark_magician",parameters:{selectedCardId:"dm-gy",fromZone:"graveyard"}}};
  activateEffect(s,r,{effect,controllerId:"p1",sourceCardId:"eternal"});
  const [resolved]=resolveChain(s,r);
  assert.equal(resolved.result.fromZone,"graveyard");
  assert.equal(s.players[0].graveyard.length,0);
  assert.equal(s.players[0].field.find(card=>card.id==="dm-gy").face_up,true);
});

test("Eternal Soul rejects an invalid target without moving cards",()=>{
  const s=createDuelState({players:[
    {id:"p1",hand:[{id:"other",name:"Dark Magician Girl",type:"monster"}],field:[{id:"eternal",name:"Eternal Soul",type:"trap",face_up:true}]},
    {id:"p2"}
  ],turnPlayerId:"p1",phase:"MAIN1"});
  const r=registry();
  const effect={id:"eternal_soul_once_per_turn",operation:{handler_id:"eternal_soul_special_summon_dark_magician",parameters:{selectedCardId:"other",fromZone:"hand"}}};
  activateEffect(s,r,{effect,controllerId:"p1",sourceCardId:"eternal"});
  assert.throws(()=>resolveChain(s,r),/Choose a Dark Magician/);
  assert.equal(s.players[0].hand[0].id,"other");
});

test("Navigation pays its banish cost at activation and negates a face-up opposing Spell/Trap",()=>{const s=createDuelState({players:[{id:"p1",graveyard:[{id:"nav",name:"Magician's Navigation",card_type:"trap"}]},{id:"p2",field:[{id:"target",name:"Test Continuous Spell",card_type:"spell",face_up:true}]}],turnPlayerId:"p1",phase:"MAIN1"});const r=registry();const effect={id:"navigation_gy",timing:["MAIN1","MAIN2"],once_per:"turn",operation:{handler_id:"magicians_navigation_gy_negate"}};activateEffect(s,r,{effect,controllerId:"p1",sourceCardId:"nav",targets:[{cardId:"target"}]});assert.equal(s.players[0].banished[0].id,"nav");const [x]=resolveChain(s,r);assert.equal(x.result.negatedCardId,"target");assert.equal(s.effectNegations[0].cardId,"target");});
test("Navigation activation is rejected without a legal face-up opposing Spell/Trap",()=>{const s=createDuelState({players:[{id:"p1",graveyard:[{id:"nav",name:"Magician's Navigation",card_type:"trap"}]},{id:"p2",field:[{id:"target",name:"Set Trap",card_type:"trap",face_up:false}]}],turnPlayerId:"p1",phase:"MAIN1"});const r=registry();const effect={id:"navigation_gy",operation:{handler_id:"magicians_navigation_gy_negate"}};assert.throws(()=>activateEffect(s,r,{effect,controllerId:"p1",sourceCardId:"nav",targets:[{cardId:"target"}]}),/face-up Spell\/Trap/);assert.equal(s.players[0].graveyard[0].id,"nav");});
test("Navigation effect negation stops a later-resolving effect from the targeted card",()=>{const s=createDuelState({players:[{id:"p1",graveyard:[{id:"nav",name:"Magician's Navigation",card_type:"trap"}]},{id:"p2",field:[{id:"target",name:"Test Continuous Spell",card_type:"spell",face_up:true}]}],turnPlayerId:"p1",phase:"MAIN1"});const r=registry();r.register("marker",({state})=>{state.players[1].lifePoints-=100;return "ran";});activateEffect(s,r,{effect:{id:"target_effect",operation:{handler_id:"marker"}},controllerId:"p2",sourceCardId:"target"});activateEffect(s,r,{effect:{id:"navigation_gy",operation:{handler_id:"magicians_navigation_gy_negate"}},controllerId:"p1",sourceCardId:"nav",targets:[{cardId:"target"}]});const results=resolveChain(s,r);assert.equal(results[0].result.negatedCardId,"target");assert.equal(results[1].negated,true);assert.equal(s.players[1].lifePoints,8000);});
test("Navigation negation expires after the current turn",()=>{const s=createDuelState({players:[{id:"p1"},{id:"p2"}],turnPlayerId:"p1"});s.effectNegations.push({cardId:"x",expiresAtTurn:1});advanceTurn(s,"p2");assert.equal(s.effectNegations.length,0);});

test("Dark Magical Circle searches only among the top three cards and adds a valid target",()=>{
  const s=createDuelState({players:[
    {id:"p1",deck:[
      {id:"top1",name:"Unrelated Monster",type:"monster"},
      {id:"circleTarget",name:"Dark Magical Circle",type:"spell",text:'Add 1 "Dark Magician" from your Deck to your hand.'},
      {id:"top3",name:"Other Spell",type:"spell",text:"Draw 1 card."},
      {id:"deep",name:"Dark Magician",type:"monster"}
    ]},
    {id:"p2"}
  ],turnPlayerId:"p1",phase:"MAIN1"});
  const r=registry();
  const effect={id:"dark_magical_circle_activation_search",operation:{handler_id:"dark_magical_circle_activation_search",parameters:{selectedCardId:"circleTarget",remainingOrderCardIds:["top3","top1"]}}};
  activateEffect(s,r,{effect,controllerId:"p1",sourceCardId:"circle"});
  const [resolved]=resolveChain(s,r);
  assert.equal(resolved.result.addedCardId,"circleTarget");
  assert.equal(s.players[0].hand[0].id,"circleTarget");
  assert.deepEqual(s.players[0].deck.slice(0,3).map(card=>card.id),["top3","top1","deep"]);
});

test("Dark Magical Circle does not search a matching card below the top three",()=>{
  const s=createDuelState({players:[{id:"p1",deck:[
    {id:"a",type:"monster",name:"A"},{id:"b",type:"spell",name:"B"},{id:"c",type:"trap",name:"C"},
    {id:"deep",type:"monster",name:"Dark Magician"}
  ]},{id:"p2"}],turnPlayerId:"p1"});
  const r=registry();
  const effect={id:"dark_magical_circle_activation_search",operation:{handler_id:"dark_magical_circle_activation_search",parameters:{selectedCardId:"deep"}}};
  activateEffect(s,r,{effect,controllerId:"p1",sourceCardId:"circle"});
  const [resolved]=resolveChain(s,r);
  assert.equal(resolved.result.addedCardId,null);
  assert.equal(s.players[0].deck.length,4);
  assert.equal(s.players[0].hand.length,0);
});

test("Dark Magical Circle banishes an opponent card after Dark Magician is summoned",()=>{
  const s=createDuelState({players:[
    {id:"p1",hand:[{id:"dm",name:"Dark Magician",type:"monster",level:7}],field:[
      {id:"circle",name:"Dark Magical Circle",type:"spell",face_up:true},
      {id:"tribute1",name:"Tribute One",type:"monster",level:4},
      {id:"tribute2",name:"Tribute Two",type:"monster",level:4}
    ]},
    {id:"p2",field:[{id:"target",name:"Opponent Monster",type:"monster"}]}
  ],turnPlayerId:"p1",phase:"MAIN1"});
  normalSummon(s,{playerId:"p1",cardId:"dm",tributeIds:["tribute1","tribute2"]});
  const r=registry();
  const effect={id:"dark_magical_circle_summon_banish",once_per:"turn",operation:{handler_id:"dark_magical_circle_summon_banish"}};
  activateEffect(s,r,{effect,controllerId:"p1",sourceCardId:"circle",targets:[{cardId:"target"}]});
  const [resolved]=resolveChain(s,r);
  assert.equal(resolved.result.banishedCardId,"target");
  assert.equal(s.players[1].field.length,0);
  assert.equal(s.players[1].banished[0].id,"target");
});

test("Dark Magical Circle summon effect rejects resolution without a Dark Magician summon this turn",()=>{
  const s=createDuelState({players:[
    {id:"p1",field:[{id:"circle",name:"Dark Magical Circle",type:"spell",face_up:true}]},
    {id:"p2",field:[{id:"target",name:"Opponent Monster",type:"monster"}]}
  ],turnPlayerId:"p1",phase:"MAIN1"});
  const r=registry();
  const effect={id:"dark_magical_circle_summon_banish",once_per:"turn",operation:{handler_id:"dark_magical_circle_summon_banish"}};
  activateEffect(s,r,{effect,controllerId:"p1",sourceCardId:"circle",targets:[{cardId:"target"}]});
  assert.throws(()=>resolveChain(s,r),/Dark Magician is summoned/);
});
