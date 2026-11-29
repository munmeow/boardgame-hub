export const FLAVORS = ['salt', 'pepper', 'lime'] as const;
export type Flavor = typeof FLAVORS[number];
export type Claim = { number: number; flavor: Flavor };
export type Card = { id: string; kind: 'standard'; number: number; flavor: Flavor }
  | { id: string; kind: 'any-number' | 'any-flavor' };
export type DrawCard = Card | { id: 'world-end'; kind: 'world-end' };
export type Challenge = 'number' | 'flavor';
export type Player = { id: string; name: string; hand: Card[]; captured: Card[]; trophies: number };
export type PileEntry = { card: Card; claim: Claim; playerId: string };
export type Window = { source: string; candidates: string[]; index: number; lastCard: boolean };
export type EndReason = 'two-trophies' | 'third-trophy' | 'world-end';
export type Event = { text: string; reveal?: { card: Card; claim: Claim; challenge: Challenge; winner: string; loser: string; penaltyDrawn?: number; capturedCount?: number; nextPlayerId?: string | null } };
export type PublicReveal = { source: string; card: Card; claim: Claim };
export type GameState = {
  publicReveals?: PublicReveal[];
  schema: 1; players: Player[]; deck: DrawCard[]; pile: PileEntry[]; turn: number;
  phase: 'turn' | 'challenge' | 'finished'; window: Window | null;
  trophiesLeft: number; endReason: EndReason | null; version: number; event: Event;
};
export type Action = { type: 'PLAY'; cardId: string; claim: Claim } | { type: 'DRAW' }
  | { type: 'ALLOW' } | { type: 'CHALLENGE'; aspect: Challenge };
export type PlayerSpec = { id: string; name: string };
export function createDeck(): Card[] {
  const cards: Card[] = [];
  for (const flavor of FLAVORS) for (let number = 1; number <= 10; number++) for (let copy = 1; copy <= 3; copy++) {
    cards.push({ id: `${flavor}-${number}-${copy}`, kind: 'standard', flavor, number });
  }
  for (let copy = 1; copy <= 5; copy++) for (const kind of ['any-number', 'any-flavor'] as const) cards.push({ id: `${kind}-${copy}`, kind });
  return cards;
}
function randomIndex(size: number, rng: () => number) {
  const r = rng();
  if (!Number.isFinite(r) || r < 0 || r >= 1) throw new Error('Random source must return a number in [0,1).');
  return Math.floor(r * size);
}
export function worldEndRange(count: number, remaining = 100 - count * 6): [number, number] {
  if (!Number.isInteger(count) || count < 2 || count > 6 || !Number.isInteger(remaining) || remaining < 0) throw new Error('Invalid setup');
  const [lo, hi] = count === 2 ? [40, 50] : count <= 4 ? [51, 60] : [61, 70];
  const upper = Math.min(hi, remaining + 1);
  return [Math.min(lo, upper), upper];
}
export function setupGame(specs: PlayerSpec[], rng = Math.random, startingIndex = 0): GameState {
  const count = specs.length;
  if (count < 2 || count > 6 || new Set(specs.map(p => p.id)).size !== count || specs.some(p => !p.id || !p.name.trim())) throw new Error('Provide 2–6 distinct players.');
  if (!Number.isInteger(startingIndex) || startingIndex < 0 || startingIndex >= count) throw new Error('Invalid starting player');
  const deck: DrawCard[] = createDeck();
  for (let i = deck.length - 1; i > 0; i--) { const j = randomIndex(i + 1, rng); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const players: Player[] = specs.map(p => ({ ...p, hand: [], captured: [], trophies: 0 }));
  for (let round = 0; round < 6; round++) for (const p of players) p.hand.push(deck.shift() as Card);
  const [lo, hi] = worldEndRange(count, deck.length);
  deck.splice(lo - 1 + randomIndex(hi - lo + 1, rng), 0, { id: 'world-end', kind: 'world-end' });
  return { schema: 1, players, deck, pile: [], turn: startingIndex, phase: 'turn', window: null, trophiesLeft: 3, endReason: null, version: 0, event: { text: `${players[startingIndex].name} starts.` } };
}
export function isLegalClaim(claim: Claim, previous?: Claim): boolean {
  if (!claim || !Number.isInteger(claim.number) || claim.number < 1 || claim.number > 10 || !FLAVORS.includes(claim.flavor)) return false;
  if (!previous) return claim.number <= 3;
  return claim.flavor === previous.flavor && (previous.number === 10 ? claim.number <= 3 : claim.number > previous.number);
}
export function legalClaims(previous?: Claim): Claim[] {
  return FLAVORS.flatMap(flavor => Array.from({ length: 10 }, (_, i) => ({ flavor, number: i + 1 })).filter(c => isLegalClaim(c, previous)));
}
export function matchesClaim(card: Card, claim: Claim, aspect: Challenge): boolean {
  return card.kind === 'standard' ? card[aspect] === claim[aspect] : card.kind === `any-${aspect}`;
}
export function activePlayerId(s: GameState): string | null {
  if (s.phase === 'finished') return null;
  return s.window ? s.window.candidates[s.window.index] : s.players[s.turn].id;
}
function nextIndex(s: GameState, id: string): number { return (s.players.findIndex(p => p.id === id) + 1) % s.players.length; }
function player(s: GameState, id: string): Player { const p = s.players.find(p => p.id === id); if (!p) throw new Error('Unknown player'); return p; }
function finish(s: GameState, reason: EndReason) { s.phase = 'finished'; s.endReason = reason; s.window = null; }
function checkEnd(s: GameState): boolean {
  if (s.phase === 'finished') return true;
  if (s.players.some(p => p.trophies >= 2)) finish(s, 'two-trophies');
  else if (s.trophiesLeft === 0) finish(s, 'third-trophy');
  else if (s.deck[0]?.kind === 'world-end' || !s.deck.length) finish(s, 'world-end');
  return (s.phase as GameState['phase']) === 'finished';
}
function draw(s: GameState, p: Player, count: number) {
  for (let i = 0; i < count; i++) {
    if (checkEnd(s)) return;
    const top = s.deck.shift();
    if (!top || top.kind === 'world-end') throw new Error('Invalid draw pile');
    p.hand.push(top);
    if (checkEnd(s)) return;
  }
}
function award(s: GameState, p: Player) {
  p.trophies++; s.trophiesLeft--; s.event.text += ` ${p.name} earns a Trophy!`;
  checkEnd(s);
}
function resumeTurn(s: GameState, index: number) {
  if (s.phase === 'finished') return;
  s.window = null; s.phase = 'turn'; s.turn = index; checkEnd(s);
}
/** Immutable authoritative reducer. Only the active player may send an action. */
function reduceAction(state: GameState, actorId: string, action: Action): GameState {
  if (activePlayerId(state) !== actorId) throw new Error('Not your action.');
  if (!action || typeof action !== 'object') throw new Error('Invalid action');
  const s = structuredClone(state);
  const actor = player(s, actorId);
  s.version++;
  if (s.phase === 'turn') {
    if (action.type === 'DRAW') {
      s.event = { text: `${actor.name} passes and draws.` }; draw(s, actor, 1); resumeTurn(s, nextIndex(s, actor.id)); return s;
    }
    if (action.type !== 'PLAY') throw new Error('Play or draw during your turn.');
    const cardIndex = actor.hand.findIndex(c => c.id === action.cardId);
    if (cardIndex < 0) throw new Error('Card not in your hand.');
    if (!isLegalClaim(action.claim, s.pile.at(-1)?.claim)) {
      s.event = { text: `${actor.name} made an illegal declaration and draws one card.` };
      draw(s, actor, 1); resumeTurn(s, nextIndex(s, actor.id)); return s;
    }
    const [card] = actor.hand.splice(cardIndex, 1);
    s.pile.push({ card, claim: { ...action.claim }, playerId: actor.id });
    s.window = { source: actor.id, candidates: Array.from({ length: s.players.length - 1 }, (_, i) => s.players[(s.turn + i + 1) % s.players.length].id), index: 0, lastCard: actor.hand.length === 0 };
    s.phase = 'challenge';
    s.event = { text: `${actor.name} declares ${action.claim.number} ${action.claim.flavor}.${s.window.lastCard ? ' LAST CARD!' : ''}` };
    return s;
  }
  const w = s.window;
  if (s.phase !== 'challenge' || !w) throw new Error('No challenge pending.');
  const source = player(s, w.source);
  if (action.type === 'ALLOW') {
    w.index++;
    if (w.index < w.candidates.length) return s;
    s.event = { text: `Everyone allows ${source.name}'s declaration.` };
    if (w.lastCard) { award(s, source); if (!checkEnd(s)) draw(s, source, 6); }
    resumeTurn(s, nextIndex(s, source.id)); return s;
  }
  if (action.type !== 'CHALLENGE' || !['number', 'flavor'].includes(action.aspect)) throw new Error('Choose a challenge or allow.');
  const top = s.pile.at(-1)!;
  const correct = !matchesClaim(top.card, top.claim, action.aspect);
  const winner = correct ? actor : source;
  const loser = correct ? source : actor;
  const capturedCount = s.pile.length;
  winner.captured.push(...s.pile.map(p => p.card)); s.pile = [];
  s.event = { text: `${winner.name} wins the ${action.aspect} challenge. ${loser.name} loses.`, reveal: { card: top.card, claim: top.claim, challenge: action.aspect, winner: winner.id, loser: loser.id } };
  // Trophy success is recorded before further draws; terminal conditions stop all draws.
  if (w.lastCard && winner.id === source.id) award(s, source);
  const beforePenalty = loser.hand.length;
  if (!checkEnd(s)) draw(s, loser, 2);
  const penaltyDrawn = loser.hand.length - beforePenalty;
  if (w.lastCard && winner.id === source.id && !checkEnd(s)) draw(s, source, 6);
  // The loser opens the new pile, regardless of their seat or challenge order.
  resumeTurn(s, s.players.findIndex(p => p.id === loser.id));
  if (s.event.reveal) Object.assign(s.event.reveal, { penaltyDrawn, capturedCount, nextPlayerId: activePlayerId(s) });
  s.event.text += ` ${loser.name} draws ${penaltyDrawn}.${s.endReason ? " Match finished." : ` ${loser.name} opens the new pile.`}`;
  return s;
}
export function applyAction(state: GameState, actorId: string, action: Action): GameState {
  const next = reduceAction(state, actorId, action);
  if (action.type === 'CHALLENGE' && next.event.reveal && state.window) {
    const { card, claim } = next.event.reveal;
    next.publicReveals = [...(state.publicReveals ?? []), { source: state.window.source, card: structuredClone(card), claim: { ...claim } }];
  }
  return next;
}
export function results(s: GameState) {
  const scores = s.players.map(p => ({ id: p.id, name: p.name, captured: p.captured.length, trophies: p.trophies, hand: p.hand.length, total: p.captured.length + p.trophies * 10 - p.hand.length }));
  const best = Math.max(...scores.map(p => p.total));
  const trophyWinner = scores.find(p => p.trophies >= 2);
  return { scores, winners: trophyWinner ? [trophyWinner.id] : scores.filter(p => p.total === best).map(p => p.id) };
}
/** Safe player-specific projection: no unrevealed pile faces, opponent cards or deck order. */
export function viewFor(s: GameState, viewerId: string) {
  return { publicReveals: structuredClone(s.publicReveals ?? []), version: s.version, phase: s.phase, actorId: activePlayerId(s), turnId: s.players[s.turn].id,
    players: s.players.map(p => ({ id: p.id, name: p.name, handCount: p.hand.length, captured: p.captured.length, trophies: p.trophies })),
    hand: structuredClone(player(s, viewerId).hand), pileCount: s.pile.length, topClaim: s.pile.at(-1)?.claim ? { ...s.pile.at(-1)!.claim } : null,
    window: structuredClone(s.window), trophiesLeft: s.trophiesLeft, event: structuredClone(s.event), endReason: s.endReason };
}
export type PlayerView = ReturnType<typeof viewFor>;
export const BOT_LEVELS = ['easy', 'normal', 'hard', 'expert'] as const;
export type BotLevel = typeof BOT_LEVELS[number];
const config = {
  easy: { threshold: .79, noise: 1.1, bluff: .55, risk: 3.0 },
  normal: { threshold: .64, noise: .55, bluff: .85, risk: 2.0 },
  hard: { threshold: .57, noise: .22, bluff: .97, risk: 1.6 },
  expert: { threshold: .53, noise: .10, bluff: .96, risk: 1.4 },
};
// Mix close estimates rather than systematically breaking ties toward number.
function chooseChallengeAspect<T extends {aspect:Challenge}>(options:T[],probability:(option:T)=>number,rng:()=>number,band:number):T {
  const [first,second]=options;
  if(!second||probability(first)===1||probability(first)-probability(second)>=band)return first;
  const chance=.5+.5*(probability(first)-probability(second))/band;
  return rng()<chance?first:second;
}
/** Expert policy uses only information available to the acting player. */
function expertAction(v: PlayerView, rng: () => number): Action {
  const multiplayer = v.players.length > 2;
  const history = v.publicReveals ?? [];
  const known = new Set([...v.hand, ...history.map(r => r.card)].map(c => c.id));
  const unseen = createDeck().filter(c => !known.has(c.id));
  const me = v.players.find(p => p.id === v.actorId)!;
  if (v.phase === 'challenge' && v.topClaim && v.window) {
    const claim = v.topClaim;
    const source = v.players.find(p => p.id === v.window!.source)!;
    const samples = history.filter(r => r.source === source.id).slice(-16);
    const options = (['number','flavor'] as const).map(aspect => {
      const count = unseen.filter(c => matchesClaim(c,claim,aspect)).length;
      if (!count) return {aspect,p:1,certain:true};
      // Availability is a weak prior: the opponent selected the card and claim.
      const availability = 1 - Math.pow(1-count/Math.max(1,unseen.length),source.handCount+1);
      const prior = aspect === 'number' ? (multiplayer ? .40 : .34) : (multiplayer ? .43 : .37);
      let weight=0, lies=0;
      samples.forEach((r,i)=>{const w=Math.pow(.90,samples.length-1-i);weight+=w;lies+=w*Number(!matchesClaim(r.card,r.claim,aspect));});
      const p = (4*prior+lies)/(4+weight);
      return {aspect,p:Math.min(.97,Math.max(.03,p+(1-availability)*.12)),certain:false};
    }).sort((a,b)=>b.p-a.p);
    const best=chooseChallengeAspect(options,o=>o.p,rng,.12);
    if(best.certain)return {type:'CHALLENGE',aspect:best.aspect};
    const pile=v.pileCount;
    const penalty=2+(v.hand.length<=2?3:0);
    const threshold=(pile+penalty)/(2*pile+penalty);
    const urgent=v.window.lastCard;
    const threat=urgent?(source.trophies>=1?.30:.13):0;
    const lead=(me.captured+10*me.trophies-me.handCount)-(source.captured+10*source.trophies-source.handCount);
    const later=v.window.candidates.length-v.window.index-1;
    const target=Math.max(.28,Math.min(.95,threshold-threat+(lead>8?.06:lead< -8?-.05:0)+later*.025
      -(multiplayer ? Math.min(.16,.045+pile*.012)+(urgent&&later===0?.08:0) : 0)));
    // Small mixed-strategy band; never challenge simply because a claim is legal.
    return best.p+(rng()-.5)*.12>target?{type:'CHALLENGE',aspect:best.aspect}:{type:'ALLOW'};
  }
  const claims=legalClaims(v.topClaim??undefined);
  if(!v.hand.length||!claims.length)return {type:'DRAW'};
  const options=v.hand.flatMap(card=>claims.map(claim=>{
    const n=matchesClaim(card,claim,'number'),f=matchesClaim(card,claim,'flavor');
    const next=legalClaims(claim);
    const remaining=v.hand.filter(c=>c.id!==card.id);
    const flexibility=remaining.filter(c=>next.some(q=>matchesClaim(c,q,'number')&&matchesClaim(c,q,'flavor'))).length;
    const opening=remaining.filter(c=>legalClaims().some(q=>matchesClaim(c,q,'number')&&matchesClaim(c,q,'flavor'))).length;
    // Full truth dominates, with hand flexibility and high claims as tie-breakers.
    const pressure = multiplayer ? Math.max(0, 4-next.length)*.15 : 0;
    const score=Number(n)*3.1+Number(f)*2.4+flexibility*.32+opening*.12+claim.number*.055+pressure+rng()*.25;
    return {card,claim,n,f,score};
  })).sort((a,b)=>b.score-a.score);
  const best=options[0];
  if(best.n&&best.f)return {type:'PLAY',cardId:best.card.id,claim:best.claim};
  const chance=multiplayer
    ? Math.min(1,(best.n||best.f ? .94 : .78)+(v.hand.length<=2?.12:0))
    : best.n||best.f ? (v.pileCount>=5?.28:.58) : .08;
  if(rng()<chance)return {type:'PLAY',cardId:best.card.id,claim:best.claim};
  return {type:'DRAW'};
}
/** All estimates use only the player projection. Revealed cards are public, not all captured cards. */
export function chooseBotAction(v: PlayerView, rng = Math.random, level: BotLevel = 'normal'): Action {
  if (level === 'expert') return expertAction(v, rng);
  const cfg = config[level] ?? config.normal;
  const advanced = level === 'hard';
  const history = advanced ? v.publicReveals ?? [] : [];
  const known = new Set([...v.hand, ...history.map(h => h.card)].map(c => c.id));
  const unseen = createDeck().filter(c => !known.has(c.id));
  if (v.phase === 'challenge' && v.topClaim && v.window) {
    const claim = v.topClaim;
    const source = v.players.find(p => p.id === v.window!.source)!;
    const estimate = (aspect: Challenge) => {
      const matching = unseen.filter(c => matchesClaim(c, claim, aspect)).length;
      if (!matching) return 1;
      const available = 1 - Math.pow(1 - matching / Math.max(1, unseen.length), source.handCount + 1);
      const prior = aspect === 'number' ? .36 : .40;
      const samples = advanced ? history.filter(r=>r.source===source.id).slice(-10) : [];
      const lies = samples.reduce((a,r)=>a+Number(!matchesClaim(r.card,r.claim,aspect)),0);
      return Math.min(.98,(prior*6+lies)/(6+samples.length)+(1-available)*.14);
    };
    if (level === 'easy') {
      if (rng() > (v.window.lastCard ? .38 : .14)) return {type:'ALLOW'};
      return {type:'CHALLENGE',aspect: rng() < .5 ? 'number' : 'flavor'};
    }
    const aspects = (['number','flavor'] as const).map(aspect=>({aspect,probability:estimate(aspect)})).sort((a,b)=>b.probability-a.probability);
    const best=chooseChallengeAspect(aspects,o=>o.probability,rng,advanced?.14:.20);
    const threat=v.window.lastCard?(source.trophies?.28:.14):0;
    const pile=v.pileCount;
    const threshold=advanced ? Math.max(.26,(pile+2)/(2*pile+2)-.12-threat-(v.players.length>2?.06:0)) : Math.max(.30,.53-threat-Math.min(.10,pile*.012));
    const noise=advanced?.22:.35;
    if(best.probability===1 || best.probability+(rng()-.5)*noise>threshold)return {type:'CHALLENGE',aspect:best.aspect};
    return {type:'ALLOW'};
  }
  const claims = legalClaims(v.topClaim ?? undefined);
  if (!v.hand.length || !claims.length) return {type:'DRAW'};
  const options = v.hand.flatMap(card => claims.map(claim => {
    const number = matchesClaim(card,claim,'number'), flavor = matchesClaim(card,claim,'flavor');
    const truth = Number(number)+Number(flavor);
    const remaining = v.hand.filter(c=>c.id!==card.id);
    const future = legalClaims(claim);
    const flexible = remaining.filter(c=>future.some(q=>matchesClaim(c,q,'number')&&matchesClaim(c,q,'flavor'))).length;
    const exposure = (number?0:1.15)+(flavor?0:.85);
    const pressure = Math.max(0, 4 - future.length) * .15;
    const wild = card.kind === 'standard' ? 0 : .16;
    const score = truth*1.4 - exposure*cfg.risk + (advanced?flexible*.25+pressure-wild:0) + rng()*cfg.noise;
    return {card,claim,truth,score};
  }));
  options.sort((a,b)=>b.score-a.score);
  const pick=options[0];
  const urgency = v.hand.length<=2 ? .12 : 0;
  const bluffChance = Math.min(1, cfg.bluff + urgency - (pick.truth===0 ? .22 : 0));
  if (pick.truth===2 || rng()<bluffChance) return {type:'PLAY',cardId:pick.card.id,claim:pick.claim};
  return {type:'DRAW'};
}

/** Shared match statistics; only publish to remote players after the match. */
export type PlayerStats={played:number;bluffs:number;challenges:number;won:number;draws:number;allows:number};
export type MatchStats=Record<string,PlayerStats>;
export function recordStats(stats:MatchStats|undefined,before:GameState,id:string,action:Action,after:GameState):MatchStats{const st={...(stats?.[id]??{played:0,bluffs:0,challenges:0,won:0,draws:0,allows:0})};if(action.type==='PLAY'){const card=before.players.find(p=>p.id===id)?.hand.find(c=>c.id===action.cardId);st.played++;if(card&&(!matchesClaim(card,action.claim,'number')||!matchesClaim(card,action.claim,'flavor')))st.bluffs++;}else if(action.type==='CHALLENGE'){st.challenges++;if(after.event.reveal?.winner===id)st.won++;}else if(action.type==='DRAW')st.draws++;else st.allows++;return {...stats,[id]:st};}
