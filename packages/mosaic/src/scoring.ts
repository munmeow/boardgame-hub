import {COLORS,resolveRound,type Game,type Player,type Tile} from "./engine.js";
export type ScoreStep={kind:"tile"|"floor"|"row"|"column"|"color";player:number;points:number;label:string;row?:number;col?:number;color?:Tile;cells?:[number,number][]};
export type RoundPlan={next:Game;steps:ScoreStep[];roundSteps:number};
export function planRound(g:Game,rng:()=>number=Math.random):RoundPlan{
 const next=resolveRound(g,rng),steps:ScoreStep[]=[];
 for(const r of next.lastRound){let score=g.players[r.player].score;for(const p of r.placements){steps.push({kind:"tile",player:r.player,points:p.points,label:"Wall placement",row:p.row,col:p.col,color:p.color,cells:[[p.row,p.col]]});score+=p.points}
 const penalty=Math.min(score,r.penalty);steps.push({kind:"floor",player:r.player,points:-penalty,label:r.penalty?"Floor penalty ("+r.penalty+")":"No floor penalty"})}
 const roundSteps=steps.length;
 if(next.phase==="finished")for(let i=0;i<next.players.length;i++){const p=next.players[i];for(let r=0;r<5;r++)if(p.wall[r].every(Boolean))steps.push({kind:"row",player:i,points:2,label:"Complete row",cells:Array.from({length:5},(_,c)=>[r,c])});for(let c=0;c<5;c++)if(p.wall.every(r=>r[c]!==null))steps.push({kind:"column",player:i,points:7,label:"Complete column",cells:Array.from({length:5},(_,r)=>[r,c])});for(const color of COLORS)if(p.wall.every(r=>r.includes(color)))steps.push({kind:"color",player:i,points:10,label:"Complete "+color+" set",cells:p.wall.map((r,i)=>[i,r.indexOf(color)])})}
 return {next,steps,roundSteps}
}
export function replayScores(g:Game,steps:ScoreStep[],count:number):Player[]{const players=g.players.map(p=>({...p,lines:p.lines.map(l=>[...l]),wall:p.wall.map(r=>[...r]),floor:[...p.floor]}));for(const s of steps.slice(0,count)){const p=players[s.player];if(s.kind==="tile"&&s.row!==undefined&&s.col!==undefined&&s.color){p.lines[s.row]=[];p.wall[s.row][s.col]=s.color}else if(s.kind==="floor")p.floor=[];p.score=Math.max(0,p.score+s.points)}return players}
