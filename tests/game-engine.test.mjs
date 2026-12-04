import test from 'node:test'; import assert from 'node:assert/strict';
import {createDeck,analyzePlay,canBeat,generatePlays,legalPlays,deal,removeCards,settlement,handStrength,chooseAiPlay,sortCards,sortHand} from '../game-engine.mjs';
const C=(r,s=0)=>({id:`${r}-${s}`,rank:r,suit:s,joker:r>15}); const cs=(...ranks)=>ranks.map((r,i)=>C(r,i%4));
test('标准牌堆54张且无重复',()=>{const d=createDeck(()=>.42);assert.equal(d.length,54);assert.equal(new Set(d.map(c=>c.id)).size,54)});
test('自动理牌支持斗地主常用从大到小及反向排列',()=>{const hand=cs(3,15,8,17,4);assert.deepEqual(sortHand(hand,'desc').map(c=>c.rank),[17,15,8,4,3]);assert.deepEqual(sortHand(hand,'asc').map(c=>c.rank),[3,4,8,15,17])});
test('发牌为17/17/17加3张底牌',()=>{const d=deal(()=>.31);assert.deepEqual(d.hands.map(x=>x.length),[17,17,17]);assert.equal(d.bottom.length,3)});
test('识别全部核心牌型',()=>{
  assert.equal(analyzePlay(cs(3)).type,'single');assert.equal(analyzePlay(cs(4,4)).type,'pair');assert.equal(analyzePlay(cs(5,5,5)).type,'triple');
  assert.equal(analyzePlay(cs(6,6,6,9)).type,'tripleSingle');assert.equal(analyzePlay(cs(7,7,7,10,10)).type,'triplePair');
  assert.equal(analyzePlay(cs(3,4,5,6,7)).type,'straight');assert.equal(analyzePlay(cs(3,3,4,4,5,5)).type,'pairStraight');
  assert.equal(analyzePlay(cs(3,3,3,4,4,4)).type,'plane');assert.equal(analyzePlay(cs(3,3,3,4,4,4,8,9)).type,'planeSingle');
  assert.equal(analyzePlay(cs(3,3,3,4,4,4,8,8,9,9)).type,'planePair');assert.equal(analyzePlay(cs(8,8,8,8)).type,'bomb');
  assert.equal(analyzePlay([C(16,4),C(17,5)]).type,'rocket');assert.equal(analyzePlay(cs(9,9,9,9,3,4)).type,'fourTwoSingle');
});
test('2和王不能进入顺子，非法牌型返回null',()=>{assert.equal(analyzePlay(cs(11,12,13,14,15)),null);assert.equal(analyzePlay(cs(3,3,4,5)),null)});
test('比较规则：同型同长度、炸弹、王炸',()=>{assert.equal(canBeat(cs(4),cs(3)),true);assert.equal(canBeat(cs(4,5,6,7,8),cs(3,4,5,6,7)),true);assert.equal(canBeat(cs(4,5,6,7,8,9),cs(3,4,5,6,7)),false);assert.equal(canBeat(cs(6,6,6,6),cs(14)),true);assert.equal(canBeat([C(16,4),C(17,5)],cs(15,15,15,15)),true)});
test('生成出牌包含组合且AI只从自己手牌合法出牌',()=>{const hand=cs(3,3,3,4,4,4,5,6,7,8,9,10,10,11,12,13,14);const all=generatePlays(hand);assert.ok(all.some(p=>p.analysis.type==='plane'));assert.ok(all.some(p=>p.analysis.type==='straight'));const pick=chooseAiPlay(hand,{lastPlay:analyzePlay(cs(9)),playerIndex:1,remaining:[10,17,17],roles:['landlord','farmer','farmer']});assert.ok(pick);assert.ok(canBeat(pick.analysis,analyzePlay(cs(9))));assert.ok(pick.cards.every(c=>hand.some(h=>h.id===c.id)))});
test('无牌可压时合法选择为空',()=>{assert.equal(legalPlays(cs(3,4,5),analyzePlay(cs(15))).length,0)});
test('移除手牌精确按id',()=>{const h=cs(3,3,4);assert.equal(removeCards(h,[h[0]]).length,2)});
test('基础结算守恒',()=>{const a=settlement([1000,1000,1000],0,0,10,4);assert.deepEqual(a,[1080,960,960]);assert.equal(a.reduce((x,y)=>x+y),3000);const b=settlement(a,0,1,10,2);assert.deepEqual(b,[1040,980,980]);assert.equal(b.reduce((x,y)=>x+y),3000)});
test('积分耗尽时不出现负数且总分守恒',()=>{const a=settlement([5,1000,1995],0,1,10,1);assert.deepEqual(a,[0,1002,1998]);assert.equal(a.reduce((x,y)=>x+y),3000)});
test('手牌质量不会读取其他玩家手牌',()=>{assert.ok(handStrength([C(16,4),C(17,5),...cs(15,15,15,15)])>handStrength(cs(3,4,5,6,7)))});
test('三名AI连续模拟20局均可合法结束且结算守恒',()=>{
  for(let game=0;game<20;game++){
    const d=deal(); const landlord=game%3; const hands=d.hands.map(x=>[...x]); hands[landlord]=sortCards([...hands[landlord],...d.bottom]);
    const roles=[0,1,2].map(i=>i===landlord?'landlord':'farmer'); let current=landlord,last=null,passes=0,winner=-1,turns=0;
    while(winner<0&&turns++<500){const previous=last&&last.player!==current?last:null;const pick=chooseAiPlay(hands[current],{lastPlay:previous,playerIndex:current,lastPlayer:previous?.player,remaining:hands.map(h=>h.length),roles});if(pick){assert.ok(analyzePlay(pick.cards));assert.ok(!previous||canBeat(pick.analysis,previous.analysis));hands[current]=removeCards(hands[current],pick.cards);last={player:current,analysis:pick.analysis};passes=0;if(!hands[current].length){winner=current;break}current=(current+1)%3}else{assert.ok(previous);passes++;if(passes>=2){current=last.player;last=null;passes=0}else current=(current+1)%3}}
    assert.ok(winner>=0,`第${game+1}局应在500手内结束`);const scores=settlement([1000,1000,1000],landlord,winner,10,1);assert.equal(scores.reduce((a,b)=>a+b),3000);
  }
});
