export const RANK_LABEL = {3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10',11:'J',12:'Q',13:'K',14:'A',15:'2',16:'小王',17:'大王'};
export const SUITS = ['♠','♥','♣','♦'];

export function createDeck(random = Math.random) {
  const deck = [];
  for (let rank = 3; rank <= 15; rank++) for (let suit = 0; suit < 4; suit++) deck.push({ id: `${rank}-${suit}`, rank, suit, joker: false });
  deck.push({ id: '16-j', rank: 16, suit: 4, joker: true }, { id: '17-j', rank: 17, suit: 5, joker: true });
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck;
}

export const sortCards = cards => [...cards].sort((a,b) => a.rank - b.rank || a.suit - b.suit);
export const sortHand = (cards, direction='desc') => direction === 'asc' ? sortCards(cards) : sortCards(cards).reverse();
const countsOf = cards => cards.reduce((m,c) => (m.set(c.rank,(m.get(c.rank)||0)+1),m),new Map());
const consecutive = ranks => ranks.every((r,i) => i === 0 || r === ranks[i-1] + 1) && ranks.at(-1) <= 14;

export function analyzePlay(input) {
  const cards = sortCards(input || []); const n = cards.length;
  if (!n) return null;
  const counts = countsOf(cards); const ranks = [...counts.keys()].sort((a,b)=>a-b); const groups = [...counts.entries()];
  if (n === 2 && ranks.length === 2 && ranks[0] === 16 && ranks[1] === 17) return play('rocket',17,n,'王炸');
  if (n === 4 && ranks.length === 1) return play('bomb',ranks[0],n,'炸弹');
  if (n === 1) return play('single',ranks[0],n,'单张');
  if (n === 2 && ranks.length === 1) return play('pair',ranks[0],n,'对子');
  if (n === 3 && ranks.length === 1) return play('triple',ranks[0],n,'三张');
  if (n === 4 && groups.some(([,c])=>c===3)) return play('tripleSingle',groups.find(([,c])=>c===3)[0],n,'三带一');
  if (n === 5 && groups.some(([,c])=>c===3) && groups.some(([,c])=>c===2)) return play('triplePair',groups.find(([,c])=>c===3)[0],n,'三带二');
  if (n >= 5 && ranks.length === n && consecutive(ranks)) return play('straight',ranks.at(-1),n,'顺子');
  if (n >= 6 && n % 2 === 0 && ranks.length === n/2 && groups.every(([,c])=>c===2) && consecutive(ranks)) return play('pairStraight',ranks.at(-1),n,'连对');

  const tripleRanks = ranks.filter(r => counts.get(r) >= 3 && r <= 14);
  for (const seq of consecutiveRuns(tripleRanks,2)) {
    const k = seq.length; const core = new Set(seq); const rest = cards.filter(c => !core.has(c.rank));
    if (n === k*3 && rest.length === 0) return play('plane',seq.at(-1),n,'飞机',k);
    if (n === k*4 && rest.length === k) return play('planeSingle',seq.at(-1),n,'飞机带单',k);
    const rc = countsOf(rest);
    if (n === k*5 && rest.length === k*2 && rc.size === k && [...rc.values()].every(c=>c===2)) return play('planePair',seq.at(-1),n,'飞机带对',k);
  }
  if (n === 6 && groups.some(([,c])=>c===4)) return play('fourTwoSingle',groups.find(([,c])=>c===4)[0],n,'四带二');
  if (n === 8 && groups.some(([,c])=>c===4)) {
    const four = groups.find(([,c])=>c===4)[0]; const rest = cards.filter(c=>c.rank!==four); const rc=countsOf(rest);
    if (rc.size===2 && [...rc.values()].every(c=>c===2)) return play('fourTwoPair',four,n,'四带两对');
  }
  return null;
}

function play(type,key,length,label,chain=1){ return {type,key,length,label,chain}; }
function consecutiveRuns(ranks,min){
  const out=[];
  for(let i=0;i<ranks.length;i++) for(let j=i+min;j<=ranks.length;j++){ const seq=ranks.slice(i,j); if(consecutive(seq)) out.push(seq); else break; }
  return out.sort((a,b)=>b.length-a.length);
}

export function canBeat(candidate, previous) {
  const a = Array.isArray(candidate) ? analyzePlay(candidate) : candidate;
  const b = Array.isArray(previous) ? analyzePlay(previous) : previous;
  if (!a) return false; if (!b) return true;
  if (a.type === 'rocket') return b.type !== 'rocket';
  if (b.type === 'rocket') return false;
  if (a.type === 'bomb' && b.type !== 'bomb') return true;
  if (a.type !== b.type || a.length !== b.length) return false;
  return a.key > b.key;
}

const choose = (arr,k,start=0,prefix=[],out=[]) => { if(k===0){out.push(prefix);return out;} for(let i=start;i<=arr.length-k;i++) choose(arr,k-1,i+1,[...prefix,arr[i]],out); return out; };
export function generatePlays(hand) {
  const cards=sortCards(hand); const byRank=new Map(); for(const c of cards){ if(!byRank.has(c.rank))byRank.set(c.rank,[]); byRank.get(c.rank).push(c); }
  const ranks=[...byRank.keys()].sort((a,b)=>a-b); const plays=[]; const add=c=>{const a=analyzePlay(c); if(a)plays.push({cards:sortCards(c),analysis:a});};
  for(const r of ranks){const g=byRank.get(r);add([g[0]]);if(g.length>=2)add(g.slice(0,2));if(g.length>=3)add(g.slice(0,3));if(g.length===4)add(g.slice());}
  if(byRank.has(16)&&byRank.has(17))add([byRank.get(16)[0],byRank.get(17)[0]]);
  const singles=ranks.flatMap(r=>[byRank.get(r)[0]]); const pairRanks=ranks.filter(r=>byRank.get(r).length>=2); const tripleRanks=ranks.filter(r=>byRank.get(r).length>=3&&r<=14);
  for(const tr of tripleRanks){const core=byRank.get(tr).slice(0,3);for(const c of singles.filter(c=>c.rank!==tr))add([...core,c]);for(const r of pairRanks.filter(r=>r!==tr))add([...core,...byRank.get(r).slice(0,2)]);}
  const straightRanks=ranks.filter(r=>r<=14); for(const seq of consecutiveRuns(straightRanks,5))add(seq.map(r=>byRank.get(r)[0]));
  for(const seq of consecutiveRuns(pairRanks.filter(r=>r<=14),3))add(seq.flatMap(r=>byRank.get(r).slice(0,2)));
  for(const seq of consecutiveRuns(tripleRanks,2)){
    const core=seq.flatMap(r=>byRank.get(r).slice(0,3)); add(core);
    const wingSingles=singles.filter(c=>!seq.includes(c.rank)); for(const wing of choose(wingSingles,seq.length).slice(0,80))add([...core,...wing]);
    const wingPairs=pairRanks.filter(r=>!seq.includes(r)); for(const wing of choose(wingPairs,seq.length).slice(0,40))add([...core,...wing.flatMap(r=>byRank.get(r).slice(0,2))]);
  }
  for(const r of ranks.filter(r=>byRank.get(r).length===4)){
    const core=byRank.get(r); const others=singles.filter(c=>c.rank!==r); for(const wing of choose(others,2).slice(0,60))add([...core,...wing]);
    const prs=pairRanks.filter(x=>x!==r); for(const wing of choose(prs,2).slice(0,30))add([...core,...wing.flatMap(x=>byRank.get(x).slice(0,2))]);
  }
  const seen=new Set(); return plays.filter(p=>{const k=p.cards.map(c=>c.id).sort().join('|');if(seen.has(k))return false;seen.add(k);return true;});
}

export function legalPlays(hand,lastPlay){ return generatePlays(hand).filter(p=>canBeat(p.analysis,lastPlay?.analysis||lastPlay)); }
export function handStrength(hand){
  const c=countsOf(hand); let score=0; if(c.has(16)&&c.has(17))score+=8;
  for(const [r,n] of c){if(n===4)score+=6;if(r===15)score+=n*1.5;if(r>=16)score+=3;if(r>=13)score+=n*.6;}
  return score;
}
export function aiBid(hand,stage,multiplier=1){const s=handStrength(hand);if(stage==='call')return s>=8?'call':'pass';return s>=11&&multiplier<8?'grab':'pass';}

export function chooseAiPlay(hand, context={}){
  const options=legalPlays(hand,context.lastPlay); if(!options.length)return null;
  const remaining=context.remaining||[17,17,17]; const danger=Math.min(...remaining.filter((_,i)=>i!==context.playerIndex))<=2;
  const teammate=context.roles?.[context.playerIndex]==='farmer' ? [0,1,2].find(i=>i!==context.playerIndex&&context.roles[i]==='farmer') : -1;
  if(context.lastPlay&&teammate>=0&&context.lastPlayer===teammate&&!danger)return null;
  const score=p=>{
    const a=p.analysis; let v=a.key*.15-p.cards.length*2;
    if(a.type==='bomb')v+=danger?-12:40;if(a.type==='rocket')v+=danger?-15:50;
    if(p.cards.length===hand.length)v-=100;
    if(['straight','pairStraight','plane','planeSingle','planePair'].includes(a.type))v-=12;
    if(context.lastPlay)v+=a.key*.3;
    return v;
  };
  return [...options].sort((a,b)=>score(a)-score(b))[0];
}

export function deal(random=Math.random){const deck=createDeck(random);return {hands:[sortCards(deck.slice(0,17)),sortCards(deck.slice(17,34)),sortCards(deck.slice(34,51))],bottom:sortCards(deck.slice(51))};}
export function removeCards(hand,cards){const ids=new Set(cards.map(c=>c.id));return hand.filter(c=>!ids.has(c.id));}
export function settlement(scores,landlord,winner,base=10,multiplier=1){
  const next=[...scores]; const unit=base*multiplier; const farmers=[0,1,2].filter(i=>i!==landlord);
  if(winner===landlord){let gain=0;for(const i of farmers){const pay=Math.min(unit,next[i]);next[i]-=pay;gain+=pay;}next[landlord]+=gain;}
  else {const total=Math.min(unit*2,next[landlord]);next[landlord]-=total;const first=Math.floor(total/2);next[farmers[0]]+=first;next[farmers[1]]+=total-first;}
  return next;
}
