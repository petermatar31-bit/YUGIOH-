import test from "node:test";
import assert from "node:assert/strict";
import { createDuelState, createEffectRegistry, activateEffect, resolveChain, advanceTurn } from "./duel-core.js";
import { countSoulServantNames, registerDarkMagicianEffects, scheduleDarkMagicianTriggers, activateScheduledDarkMagicianTrigger, passScheduledDarkMagicianTrigger } from "./dark-magician-effects.js";
import { normalSummon } from "./summon-core.js";

function stateWithSoulServant() {
  return createDuelState({ players: [
    { id:"p1", deck:[{id:"d1"},{id:"d2"},{id:"d3"},{id:"d4"}], graveyard:[{id:"ss",name:"Soul Servant",type:"spell"}], field:[{id:"dm",name:"Dark Magician",type:"monster"},{id:"hidden",name:"Dark Magician Girl",type:"monster",faceDown:true}] },
    { id:"p2", graveyard:[{id:"girl",name:"Dark Magician Girl",type:"monster"},{id:"mahad",name:"Palladium Oracle Mahad",type:"monster"},{id:"other",name:"Blue-Eyes White Dragon",type:"monster"}], field:[{id:"mana",name:"Palladium Oracle Mana",type:"monster"}] }
  ], turnPlayerId:"p1", phase:"MAIN1" });
}
function registry(){const r=createEffectRegistry();registerDarkMagicianEffects(r);return r;}
const soul={id:"soul_servant_gy",category:"ignition",timing:["MAIN1","MAIN2"],once_per:"turn",operation:{handler_id:"soul_servant_gy_draw"}};

test("Soul Servant counts distinct qualifying names across both fields and Graveyards",()=>assert.deepEqual([...countSoulServantNames(stateWithSoulServant())].sort(),["Dark Magician","Dark Magician Girl"]));
test("Soul Servant pays its banish cost on activation, then draws at resolution",()=>{const s=stateWithSoulServant(),r=registry();activateEffect(s,r,{effect:soul,controllerId:"p1",sourceCardId:"ss"});assert.equal(s.players[0].graveyard.some(c=>c.id==="ss"),false);assert.equal(s.players[0].banished[0].id,"ss");const [x]=resolveChain(s,r);assert.equal(x.result.drawCount,2);assert.deepEqual(x.result.drawnCardIds,["d1","d2"]);});
test("Soul Servant activation is rejected if it is not in the controller's Graveyard",()=>{const s=stateWithSoulServant(),r=registry();s.players[0].graveyard=[];assert.throws(()=>activateEffect(s,r,{effect:soul,controllerId:"p1",sourceCardId:"ss"}),/must be in its controller's Graveyard/);assert.equal(s.usedEffectsThisTurn.length,0);});
test("Soul Servant excludes face-down field monsters and non-monsters",()=>{const s=stateWithSoulServant();s.players[0].field=[{id:"h",name:"Dark Magician Girl",type:"monster",faceDown:true},{id:"sp",name:"Dark Magician",type:"spell"}];s.players[1].field=[];s.players[1].graveyard=[];assert.equal(countSoulServantNames(s).size,0);});
test("Soul Servant draws as many as remain if Deck has fewer cards than the count",()=>{const s=stateWithSoulServant(),r=registry();s.players[0].deck=[{id:"only"}];activateEffect(s,r,{effect:soul,controllerId:"p1",sourceCardId:"ss"});const [x]=resolveChain(s,r);assert.equal(x.result.drawCount,1);assert.deepEqual(x.result.drawnCardIds,["only"]);});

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
    {id:"p1",hand:[{id:"dm",name:"Dark Magician",type:"monster",level:7}],field:[{id:"circle",name:"Dark Magical Circle",type:"spell",face_up:true},{id:"tribute1",name:"Test Tribute 1",type:"monster",level:4},{id:"tribute2",name:"Test Tribute 2",type:"monster",level:4}]},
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

test("Dark Magical Circle summon effect rejects activation without a Dark Magician summon this turn",()=>{
  const s=createDuelState({players:[
    {id:"p1",field:[{id:"circle",name:"Dark Magical Circle",type:"spell",face_up:true}]},
    {id:"p2",field:[{id:"target",name:"Opponent Monster",type:"monster"}]}
  ],turnPlayerId:"p1",phase:"MAIN1"});
  const r=registry();
  const effect={id:"dark_magical_circle_summon_banish",once_per:"turn",operation:{handler_id:"dark_magical_circle_summon_banish"}};
  assert.throws(()=>activateEffect(s,r,{effect,controllerId:"p1",sourceCardId:"circle",targets:[{cardId:"target"}]}),/Dark Magician is summoned/);
  assert.equal(s.usedEffectsThisTurn.length,0);
});


test("Soul Servant does not count Palladium monsters as Dark Magician names", () => {
  const s = createDuelState({ players: [
    { id: "p1", field: [{ id: "mahad", name: "Palladium Oracle Mahad", type: "monster" }] },
    { id: "p2", graveyard: [{ id: "mana", name: "Palladium Oracle Mana", type: "monster" }] }
  ], turnPlayerId: "p1" });
  assert.equal(countSoulServantNames(s).size, 0);
});

test("Dark Magical Circle can add Dark Magician Girl from the top three", () => {
  const s = createDuelState({ players: [
    { id: "p1", deck: [
      { id: "girl", name: "Dark Magician Girl", type: "monster" },
      { id: "other", name: "Other", type: "monster" },
      { id: "last", name: "Last", type: "monster" }
    ] },
    { id: "p2" }
  ], turnPlayerId: "p1" });
  const r = registry();
  const effect = { id: "circle-search-girl", operation: {
    handler_id: "dark_magical_circle_activation_search",
    parameters: { selectedCardId: "girl" }
  } };
  activateEffect(s, r, { effect, controllerId: "p1", sourceCardId: "circle" });
  const [resolved] = resolveChain(s, r);
  assert.equal(resolved.result.addedCardId, "girl");
  assert.equal(s.players[0].hand[0].id, "girl");
});

test("Dark Magical Circle recognizes a Spell/Trap listing Dark Magician Girl", () => {
  const s = createDuelState({ players: [
    { id: "p1", deck: [
      { id: "girl-spell", name: "Test Spell", type: "spell", text: "A card that mentions 'Dark Magician Girl'." },
      { id: "b", name: "B", type: "monster" },
      { id: "c", name: "C", type: "monster" }
    ] },
    { id: "p2" }
  ], turnPlayerId: "p1" });
  const r = registry();
  const effect = { id: "circle-search-girl-spell", operation: {
    handler_id: "dark_magical_circle_activation_search",
    parameters: { selectedCardId: "girl-spell" }
  } };
  activateEffect(s, r, { effect, controllerId: "p1", sourceCardId: "circle" });
  const [resolved] = resolveChain(s, r);
  assert.equal(resolved.result.addedCardId, "girl-spell");
});


test("Magician's Rod searches a Spell/Trap that specifically lists Dark Magician after its Normal Summon", () => {
  const s = createDuelState({ players: [
    { id: "p1", hand: [{ id: "rod", name: "Magician's Rod", type: "monster", level: 3 }],
      deck: [
        { id: "girl-only", name: "Girl Support", type: "spell", text: "Mentions 'Dark Magician Girl' only." },
        { id: "dm-support", name: "Dark Magician Support", type: "trap", text: "This card lists 'Dark Magician'." }
      ] },
    { id: "p2" }
  ], turnPlayerId: "p1", phase: "MAIN1" });
  normalSummon(s, { playerId: "p1", cardId: "rod" });
  const r = registry();
  const effect = { id: "rod-normal-search", once_per: "turn",
    operation: { handler_id: "magicians_rod_normal_summon_search" } };
  activateEffect(s, r, { effect, controllerId: "p1", sourceCardId: "rod" });
  const [resolved] = resolveChain(s, r);
  assert.equal(resolved.result.addedCardId, "dm-support");
  assert.equal(s.players[0].hand.some((card) => card.id === "dm-support"), true);
  assert.equal(s.players[0].deck.some((card) => card.id === "girl-only"), true);
});

test("Magician's Rod search cannot resolve if Rod was not Normal Summoned this turn", () => {
  const s = createDuelState({ players: [
    { id: "p1", field: [{ id: "rod", name: "Magician's Rod", type: "monster", face_up: true }],
      deck: [{ id: "support", type: "spell", text: "Lists 'Dark Magician'." }] },
    { id: "p2" }
  ], turnPlayerId: "p1", phase: "MAIN1" });
  const r = registry();
  const effect = { id: "rod-normal-search", operation: {
    handler_id: "magicians_rod_normal_summon_search"
  } };
  activateEffect(s, r, { effect, controllerId: "p1", sourceCardId: "rod" });
  assert.throws(() => resolveChain(s, r), /Normal Summoned this turn/);
  assert.equal(s.players[0].hand.length, 0);
});


test("Dark Magical Circle automatically queues a player choice after Dark Magician is summoned", () => {
  const s = createDuelState({ players: [
    { id: "p1", hand: [{ id: "dm", name: "Dark Magician", type: "monster", level: 7 }],
      field: [
        { id: "circle", name: "Dark Magical Circle", type: "spell", face_up: true },
        { id: "t1", name: "Tribute 1", type: "monster", level: 4 },
        { id: "t2", name: "Tribute 2", type: "monster", level: 4 }
      ] },
    { id: "p2", field: [{ id: "target", name: "Opponent card", type: "monster" }] }
  ], turnPlayerId: "p1" });
  const summonEvent = normalSummon(s, { playerId: "p1", cardId: "dm", tributeIds: ["t1", "t2"] });
  const pending = scheduleDarkMagicianTriggers(s, summonEvent);
  assert.equal(pending.length, 1);
  assert.equal(s.pendingTriggers[0].sourceCardId, "circle");
  assert.equal(s.pendingTriggers[0].handlerId, "dark_magical_circle_summon_banish");
  const r = registry();
  activateScheduledDarkMagicianTrigger(s, r, { triggerId: pending[0].id, targetCardId: "target" });
  assert.equal(s.pendingTriggers.length, 0);
  const [resolved] = resolveChain(s, r);
  assert.equal(resolved.result.banishedCardId, "target");
  assert.equal(s.players[1].banished[0].id, "target");
});

test("Dark Magical Circle does not queue from face-down Circle or another player's summon", () => {
  const s = createDuelState({ players: [
    { id: "p1", field: [{ id: "circle", name: "Dark Magical Circle", type: "spell", face_up: false }] },
    { id: "p2" }
  ], turnPlayerId: "p1" });
  const event = { type: "MONSTER_SUMMONED", playerId: "p2", cardId: "dm", cardName: "Dark Magician", turnNumber: 1 };
  assert.deepEqual(scheduleDarkMagicianTriggers(s, event), []);
  assert.equal(s.pendingTriggers.length, 0);
});

test("Magician's Rod queues its optional search trigger only after its Normal Summon", () => {
  const s = createDuelState({ players: [
    { id: "p1", hand: [{ id: "rod", name: "Magician's Rod", type: "monster", level: 3 }],
      deck: [{ id: "support", name: "Support", type: "spell", text: "Lists 'Dark Magician'." }] },
    { id: "p2" }
  ], turnPlayerId: "p1" });
  const event = normalSummon(s, { playerId: "p1", cardId: "rod" });
  const [pending] = scheduleDarkMagicianTriggers(s, event);
  assert.equal(pending.handlerId, "magicians_rod_normal_summon_search");
  const r = registry();
  activateScheduledDarkMagicianTrigger(s, r, { triggerId: pending.id });
  const [resolved] = resolveChain(s, r);
  assert.equal(resolved.result.addedCardId, "support");
  assert.equal(s.players[0].hand.some((card) => card.id === "support"), true);
});

test("A pending optional trigger can be passed and is removed from the queue", () => {
  const s = createDuelState({ players: [{ id: "p1" }, { id: "p2" }], turnPlayerId: "p1" });
  s.pendingTriggers.push({ id: "optional-1", status: "pending" });
  assert.equal(passScheduledDarkMagicianTrigger(s, "optional-1"), true);
  assert.equal(s.pendingTriggers.length, 0);
  assert.equal(passScheduledDarkMagicianTrigger(s, "missing"), false);
});
