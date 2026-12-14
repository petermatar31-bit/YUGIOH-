import test from "node:test";
import assert from "node:assert/strict";
import { validateDeck, shuffleDeck, drawCards, prepareDuelDecks } from "./deck-core.js";

const cards=(prefix,count)=>Array.from({length:count},(_,i)=>({id:`${prefix}-${i+1}`,name:`Test ${i+1}`,type:"monster"}));

test("validates standard main, extra and side deck limits",()=>{
 assert.equal(validateDeck({main:cards("m",40),extra:cards("e",15),side:cards("s",15)}).valid,true);
 assert.equal(validateDeck({main:cards("m",39)}).valid,false);
 assert.equal(validateDeck({main:cards("m",61)}).valid,false);
 assert.equal(validateDeck({main:cards("m",40),extra:cards("e",16)}).valid,false);
});
test("rejects duplicate card instance IDs across deck sections",()=>{
 const main=cards("m",40); const extra=[{id:main[0].id}];
 assert.equal(validateDeck({main,extra}).valid,false);
});
test("shuffles without mutating original and accepts deterministic RNG",()=>{
 const source=cards("m",4); const result=shuffleDeck(source,()=>0);
 assert.deepEqual(source.map(c=>c.id),["m-1","m-2","m-3","m-4"]);
 assert.equal(result.length,4);
});
test("draws requested cards and reports deck-out",()=>{
 const player={deck:cards("m",2),hand:[]};
 const result=drawCards(player,3);
 assert.equal(result.drawn,2); assert.equal(result.deckOut,true);
 assert.equal(player.hand.length,2); assert.equal(player.deck.length,0);
});
test("prepares both players with shuffled decks and five-card opening hands",()=>{
 const player={id:"p1",decks:{main:cards("p",40),extra:[],side:[]}};
 const opponent={id:"p2",decks:{main:cards("o",40),extra:[],side:[]}};
 const result=prepareDuelDecks(player,opponent,{rng:()=>0.5});
 assert.equal(result.player.handCount,5); assert.equal(result.opponent.handCount,5);
 assert.equal(result.player.deckCount,35); assert.equal(result.opponent.deckCount,35);
});
