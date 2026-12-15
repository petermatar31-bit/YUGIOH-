import { createDuelState, createEffectRegistry, activateEffect, resolveChain } from "../Game/Core/duel-core.js";
import { normalSummon } from "../Game/Core/summon-core.js";
import { countSoulServantNames, registerDarkMagicianEffects } from "../Game/Core/dark-magician-effects.js";

const $ = (id) => document.getElementById(id);
const makeRegistry = () => { const r=createEffectRegistry(); registerDarkMagicianEffects(r); return r; };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const describe = (state) => state.players.map(p => p.id+
  " | Hand: "+p.hand.map(c=>c.name).join(", ")+
  " | Field: "+p.field.map(c=>c.name).join(", ")+
  " | GY: "+p.graveyard.map(c=>c.name).join(", ")+
  " | Banished: "+p.banished.map(c=>c.name).join(", ")).join("\n");

const tests = {
 soul() {
  const state=createDuelState({players:[
   {id:"you",graveyard:[{id:"ss",name:"Soul Servant",type:"spell"}],
    field:[{id:"dm",name:"Dark Magician",type:"monster"}],
    deck:[{id:"d1",name:"Draw 1"},{id:"d2",name:"Draw 2"},{id:"d3",name:"Draw 3"}]},
   {id:"opponent",graveyard:[
    {id:"girl",name:"Dark Magician Girl",type:"monster"},
    {id:"mahad",name:"Palladium Oracle Mahad",type:"monster"}],
    field:[{id:"mana",name:"Palladium Oracle Mana",type:"monster"}]}
  ],turnPlayerId:"you",phase:"MAIN1"});
  assert(countSoulServantNames(state).size===2,"Expected only Dark Magician and Dark Magician Girl to count.");
  const r=makeRegistry();
  activateEffect(state,r,{effect:{id:"soul_servant_gy",once_per:"turn",timing:["MAIN1","MAIN2"],operation:{handler_id:"soul_servant_gy_draw"}},controllerId:"you",sourceCardId:"ss"});
  assert(state.players[0].banished.some(c=>c.id==="ss"),"Soul Servant should be banished as activation cost.");
  const [resolved]=resolveChain(state,r);
  assert(resolved.result.drawCount===2,"Expected to draw exactly 2 cards.");
  assert(state.players[0].hand.length===2,"Two cards should be in hand.");
  return "PASS — Soul Servant banished; drew 2 cards. Palladium monsters correctly excluded.\n"+describe(state);
 },
 rod() {
  const state=createDuelState({players:[
   {id:"you",hand:[{id:"rod",name:"Magician's Rod",type:"monster",level:3}],
    deck:[
     {id:"girl-only",name:"Girl-only support",type:"spell",text:"Mentions 'Dark Magician Girl' only."},
     {id:"dm-support",name:"Dark Magician support",type:"trap",text:"Lists 'Dark Magician'."}]},
   {id:"opponent"}
  ],turnPlayerId:"you",phase:"MAIN1"});
  normalSummon(state,{playerId:"you",cardId:"rod"});
  const r=makeRegistry();
  activateEffect(state,r,{effect:{id:"rod-search",once_per:"turn",operation:{handler_id:"magicians_rod_normal_summon_search"}},controllerId:"you",sourceCardId:"rod"});
  const [resolved]=resolveChain(state,r);
  assert(resolved.result.addedCardId==="dm-support","Rod should add the exact Dark Magician support card.");
  assert(state.players[0].deck.some(c=>c.id==="girl-only"),"Girl-only mention should not be selected by Rod.");
  return "PASS — Rod Normal Summoned; exact Dark Magician Spell/Trap added.\n"+describe(state);
 },
 circleSearch() {
  const state=createDuelState({players:[
   {id:"you",deck:[
    {id:"top1",name:"Dark Magician Girl",type:"monster"},
    {id:"top2",name:"Girl support",type:"spell",text:"Lists 'Dark Magician Girl'."},
    {id:"top3",name:"Unrelated card",type:"monster"},
    {id:"deep",name:"Dark Magician",type:"monster"}]},
   {id:"opponent"}
  ],turnPlayerId:"you",phase:"MAIN1"});
  const r=makeRegistry();
  activateEffect(state,r,{effect:{id:"circle-search",operation:{handler_id:"dark_magical_circle_activation_search",parameters:{selectedCardId:"top2",remainingOrderCardIds:["top3","top1"]}}},controllerId:"you",sourceCardId:"circle"});
  const [resolved]=resolveChain(state,r);
  assert(resolved.result.addedCardId==="top2","Circle should add the eligible Spell/Trap among the top three.");
  assert(state.players[0].deck[0].id==="top3"&&state.players[0].deck[1].id==="top1","Remaining inspected cards should be placed in requested order.");
  return "PASS — eligible Dark Magician Girl support added; remaining top cards reordered.\n"+describe(state);
 },
 circleBanish() {
  const state=createDuelState({players:[
   {id:"you",hand:[{id:"dm",name:"Dark Magician",type:"monster",level:7}],
    field:[
     {id:"circle",name:"Dark Magical Circle",type:"spell",face_up:true},
     {id:"tribute1",name:"Training Monster 1",type:"monster",level:4},
     {id:"tribute2",name:"Training Monster 2",type:"monster",level:4}]},
   {id:"opponent",field:[{id:"target",name:"Opponent card",type:"monster"}]}
  ],turnPlayerId:"you",phase:"MAIN1"});
  normalSummon(state,{playerId:"you",cardId:"dm",tributeIds:["tribute1","tribute2"]});
  const r=makeRegistry();
  activateEffect(state,r,{effect:{id:"circle-banish",once_per:"turn",operation:{handler_id:"dark_magical_circle_summon_banish"}},controllerId:"you",sourceCardId:"circle",targets:[{cardId:"target"}]});
  const [resolved]=resolveChain(state,r);
  assert(resolved.result.banishedCardId==="target","Circle should banish the targeted opposing card.");
  assert(state.players[1].banished.some(c=>c.id==="target"),"Target should be in the Banished Zone.");
  return "PASS — Dark Magician Tribute Summoned; opponent's target banished.\n"+describe(state);
 },
 navigation() {
  const state=createDuelState({players:[
   {id:"you",graveyard:[{id:"nav",name:"Magician's Navigation",type:"trap"}]},
   {id:"opponent",field:[{id:"target",name:"Face-up Continuous Spell",type:"spell",face_up:true}]}
  ],turnPlayerId:"you",phase:"MAIN1"});
  const r=makeRegistry();
  activateEffect(state,r,{effect:{id:"navigation-gy",once_per:"turn",operation:{handler_id:"magicians_navigation_gy_negate"}},controllerId:"you",sourceCardId:"nav",targets:[{cardId:"target"}]});
  assert(state.players[0].banished.some(c=>c.id==="nav"),"Navigation should be banished as cost.");
  const [resolved]=resolveChain(state,r);
  assert(resolved.result.negatedCardId==="target","Navigation should mark the target effect as negated.");
  assert(state.effectNegations.some(e=>e.cardId==="target"),"Negation record should be stored.");
  return "PASS — Navigation banished; opposing face-up Spell/Trap negation recorded.\n"+describe(state);
 }
};

function runOne(name) {
 const status=$("status-"+name),detail=$("detail-"+name);
 try { const result=tests[name]();status.textContent="PASS";status.className="status pass";detail.textContent=result; }
 catch(error) { status.textContent="FAIL";status.className="status fail";detail.textContent="FAIL — "+error.message; }
 updateSummary();
}
function updateSummary() {
 const statuses=["soul","rod","circleSearch","circleBanish","navigation"].map(k=>$("status-"+k).textContent);
 const passed=statuses.filter(x=>x==="PASS").length,failed=statuses.filter(x=>x==="FAIL").length,untested=statuses.length-passed-failed;
 $("summary").textContent=passed+" passed · "+failed+" failed · "+untested+" not tested";
}
document.querySelectorAll("[data-run]").forEach(button=>button.addEventListener("click",()=>runOne(button.dataset.run)));
$("runAll").addEventListener("click",()=>Object.keys(tests).forEach(runOne));
$("resetAll").addEventListener("click",()=>{
 ["soul","rod","circleSearch","circleBanish","navigation"].forEach(k=>{$("status-"+k).textContent="Not tested";$("status-"+k).className="status";$("detail-"+k).textContent="Waiting for test.";});
 $("summary").textContent="Ready. Run all tests or test a card individually.";
});
