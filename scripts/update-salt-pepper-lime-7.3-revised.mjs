import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'apps/web/src/app/games/salt-pepper-lime');
const file=path.join(dir,'SaltPepperLime.tsx');
if(!fs.existsSync(file)||!fs.existsSync(path.join(dir,'GeometricCards.tsx'))) throw new Error('Extract ZIP in the project root. Phase 7.2 or 7.3 must already be installed.');
const original=fs.readFileSync(file,'utf8');
let source=original.replace(/\r\n/g,'\n');
const imported="import { CardFace, CardBack, TrophyCard, WorldEndCard } from './GeometricCards';";
if(!source.includes(imported)) {
  const pipStart=source.indexOf('function Pip({ flavor }');
  const positions=source.indexOf('const POSITIONS: Record<number, [number, number][]> = {');
  const start=positions>=0?positions:pipStart;
  const end=source.indexOf('export default function SaltPepperLime()',start);
  if(pipStart<0||start<0||end<0||!source.slice(start,end).includes('function CardFace(')||!source.slice(start,end).includes('function CardBack(')) throw new Error('Unexpected card component layout. No existing source changed.');
  const segment=source.slice(start,end);
  const remainder=source.slice(0,start)+source.slice(end);
  if(/\bPip\b|\bPOSITIONS\b/.test(remainder)) throw new Error('Pip or POSITIONS is used outside the card section. Merge manually.');
  if(!segment.includes('viewBox="0 0 100 140"')) throw new Error('Card layout differs. Merge manually.');
  source=remainder.replace(/^import \{ (?:CAT_ART|FULL_CARD_ART) \} from '\.\/(?:card-art|full-card-art)';\n/gm,'');
  const trophy='<span className="spl-trophy" aria-hidden="true">🏆</span>';
  const draw='<div className="spl-table-card"><CardBack/></div><strong>Draw pile</strong>';
  if(!source.includes(trophy)||!source.includes(draw)) throw new Error('Table differs from known versions. No existing source changed.');
  source=source.replace(', type Card, type Claim', ', type Claim');
  source=imported+'\n'+source.replace(trophy,'<div className="spl-table-card"><TrophyCard/></div>').replace(draw,'<div className="spl-table-card">{game.endReason===\'world-end\'?<WorldEndCard/>:<CardBack/>}</div><strong>Draw pile</strong>');
  if(/\bCAT_ART\b|\bFULL_CARD_ART\b/.test(source)) throw new Error('Old art references remain. No existing source changed.');
}
const cssFile=path.join(dir,'salt-pepper-lime.css');
const css=fs.readFileSync(cssFile,'utf8');
const marker='/* Phase 7.3 Revised: geometric cards */';
const extra=`\n${marker}\n.spl .spl-geometric{aspect-ratio:2/3;font-family:system-ui,Arial,sans-serif;}\n.spl .spl-hand-card:hover:not(:disabled){transform:translateY(-3px);border-color:#e8c97a;}\n.spl .spl-hand-card[aria-pressed=true]{border-color:#ffe094;transform:translateY(-3px);}\n@media(hover:none){.spl .spl-hand-card:hover:not(:disabled):not([aria-pressed=true]){transform:none;}}\n@media(prefers-reduced-motion:reduce){.spl .spl-hand-card{transition:none;}}\n`;
fs.writeFileSync(file,original.includes('\r\n')?source.replace(/\n/g,'\r\n'):source,'utf8');
if(!css.includes(marker))fs.appendFileSync(cssFile,extra);
// Only remove known legacy files, after checking other source files do not reference them.
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(['node_modules','dist','.git'].includes(e.name)?[]:walk(path.join(d,e.name))):[path.join(d,e.name)]);}
const refs=walk(path.join(root,'apps/web/src')).filter(p=>/\.(tsx?|jsx?|css)$/.test(p)&&!['card-art.ts','full-card-art.ts'].includes(path.basename(p))).map(p=>fs.readFileSync(p,'utf8')).join('\n');
if(!/card-art|assets\/(cats|full-cards)|CAT_ART|FULL_CARD_ART/.test(refs)) {
  for(const name of ['card-art.ts','full-card-art.ts'])fs.rmSync(path.join(dir,name),{force:true});
  for(const folder of ['cats','full-cards']){
    const assetDir=path.join(dir,'assets',folder);
    if(!fs.existsSync(assetDir))continue;
    for(const name of fs.readdirSync(assetDir))if(/^(salt|pepper|lime)-(10|[1-9])\.(webp|png|jpe?g)$/i.test(name))fs.rmSync(path.join(assetDir,name),{force:true});
    if(!fs.readdirSync(assetDir).length)fs.rmdirSync(assetDir);
  }
} else console.warn('Legacy assets retained because other game source still references them.');
console.log('Phase 7.3 Revised installed. Engine and save data unchanged.');
