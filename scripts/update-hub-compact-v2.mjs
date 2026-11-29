import fs from 'node:fs';
import path from 'node:path';
const app = path.resolve('apps/web/src/app/App.tsx');
const css = path.resolve('apps/web/src/app/hub.css');
const oldApp = fs.readFileSync(app,'utf8');
const oldCss = fs.readFileSync(css,'utf8');
const nl = oldApp.includes('\r\n') ? '\r\n' : '\n';
let next = oldApp;
if (!oldApp.includes('className="bgh-grid"')) {
  const heading = /(<h2 id="bgh-games-title">Available games<\/h2>)(\s*)(?=<article className="bgh-game-card")/;
  const last = /(<article className="bgh-game-card bgh-spl-entry">[\s\S]*?<\/article>)/;
  if (!heading.test(next) || !last.test(next)) throw new Error('Unexpected App.tsx layout; no changes made.');
  next = next.replace(heading, '$1'+nl+'            <div className="bgh-grid">$2');
  next = next.replace(last, '$1'+nl+'            </div>');
}
if (!oldCss.includes('.bgh-home') || !oldCss.includes('.bgh-game-card')) throw new Error('Unexpected CSS; no changes made.');
const block = `/* BEGIN COMPACT LIBRARY V2 */
.bgh-home { max-width: 1680px; padding: clamp(16px, 3vw, 36px) 20px; }
.bgh-home .bgh-intro { margin-bottom: 24px; }
.bgh-home .bgh-intro h1 { font-size: clamp(26px, 3vw, 40px); }
.bgh-home .bgh-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; align-items: stretch; }
.bgh-home .bgh-grid > .bgh-game-card { max-width: none; width: 100%; display: flex; flex-direction: column; border-radius: 12px; }
.bgh-grid .bgh-cover { height: 110px; flex: none; }
.bgh-grid .bgh-cover-ring { width: 110px; }
.bgh-grid .bgh-cover-ring--inner { width: 75px; }
.bgh-grid .bgh-cover-mark { font-size: 42px; transform: translateY(-7px); }
.bgh-grid .bgh-cover-label { font-size: 9px; bottom: 8px; }
.bgh-grid .bgh-card-body { padding: 12px; flex: 1; display: flex; flex-direction: column; min-width: 0; }
.bgh-grid .bgh-card-body h3 { font-size: 16px; line-height: 1.3; }
.bgh-grid .bgh-card-body > p { font-size: 12px; margin: 8px 0; }
.bgh-grid .bgh-card-body > .bgh-eyebrow { font-size: 9px; margin: 0 0 6px; }
.bgh-grid .bgh-tags { gap: 4px; margin: 8px 0 12px; }
.bgh-grid .bgh-tags span { font-size: 10px; padding: 2px 5px; }
.bgh-grid .bgh-primary, .bgh-grid .bgh-rules-link { font-size: 12px; padding: 7px 5px; min-height: 34px; }
.bgh-grid .bgh-primary + .bgh-primary, .bgh-grid .bgh-rules-link { margin-top: 6px; }
.bgh-grid .bgh-card-body > .bgh-note { font-size: 10px; }
@media (max-width: 1050px) { .bgh-home .bgh-grid { grid-template-columns: repeat(4,minmax(0,1fr)); } }
@media (max-width: 820px) { .bgh-home .bgh-grid { grid-template-columns: repeat(3,minmax(0,1fr)); } }
@media (max-width: 600px) { .bgh-home .bgh-grid { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; } .bgh-home { padding-inline: 12px; } }
@media (max-width: 340px) { .bgh-home .bgh-grid { grid-template-columns: 1fr; } }
@media (pointer: coarse) { .bgh-grid .bgh-primary, .bgh-grid .bgh-rules-link { min-height: 44px; } }
/* END COMPACT LIBRARY V2 */`;
const nextCss = oldCss.replace(/\/\* BEGIN COMPACT LIBRARY V2 \*\/[\s\S]*?\/\* END COMPACT LIBRARY V2 \*\//g,'').trimEnd()+'\n\n'+block+'\n';
for (const [file, before, after] of [[app,oldApp,next],[css,oldCss,nextCss]]) {
 if (before===after) continue;
 const backup=file+'.compact-v2.bak';
 if (!fs.existsSync(backup)) fs.copyFileSync(file,backup);
 fs.writeFileSync(file,after,'utf8');
}
console.log('Compact library V2 applied.');
