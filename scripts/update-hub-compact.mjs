import {readFileSync,writeFileSync,existsSync,copyFileSync} from 'node:fs';
const path='apps/web/src/app/hub.css';
if(!existsSync(path)) throw new Error('Run from repository root: missing '+path);
const old=readFileSync(path,'utf8');
if(!old.includes('.bgh-grid') || !old.includes('.bgh-home')) throw new Error('Unexpected hub stylesheet; no changes made.');
const start='/* BEGIN COMPACT GAME LIBRARY */', end='/* END COMPACT GAME LIBRARY */';
const css=`${start}
/* Only the library, not the game screens. */
.bgh-home { width: 100%; max-width: 1800px; padding: 24px clamp(12px, 2vw, 32px); }
.bgh-home .bgh-intro { margin-bottom: 24px; }
.bgh-home .bgh-grid { display:grid; grid-template-columns: repeat(5,minmax(0,1fr)); gap:12px; align-items:stretch; }
.bgh-home .bgh-grid > .bgh-game-card { display:flex; flex-direction:column; min-width:0; border-radius:12px; }
.bgh-home .bgh-grid .bgh-cover { height:auto; aspect-ratio: 2.3; min-height:64px; flex-shrink:0; }
.bgh-home .bgh-grid .bgh-cover-ring { width:100px; }
.bgh-home .bgh-grid .bgh-cover-ring--inner { width:70px; }
.bgh-home .bgh-grid .bgh-cover-mark { font-size:38px; transform:translateY(-7px); }
.bgh-home .bgh-grid .bgh-cover-label { bottom:7px; font-size:9px; letter-spacing:.12em; }
.bgh-home .bgh-grid .bgh-card-body { flex:1; display:flex; flex-direction:column; gap:7px; padding:12px; min-width:0; }
.bgh-home .bgh-grid .bgh-card-body h3 { font-size:17px; line-height:1.2; margin:0; overflow-wrap:anywhere; }
.bgh-home .bgh-grid .bgh-card-body .bgh-eyebrow { font-size:9px; letter-spacing:.06em; margin:0; }
.bgh-home .bgh-grid .bgh-card-body > p:not(.bgh-eyebrow):not(.bgh-note) { font-size:12px; line-height:1.4; margin:0; flex:1; }
.bgh-home .bgh-grid .bgh-tags { gap:4px; margin:3px 0; }
.bgh-home .bgh-grid .bgh-tags span { font-size:10px; padding:2px 5px; }
.bgh-home .bgh-grid .bgh-primary, .bgh-home .bgh-grid .bgh-rules-link { font-size:12px; line-height:1.3; padding:8px 5px; min-height:34px; margin:0; border-radius:6px; white-space:normal; }
.bgh-home .bgh-grid .bgh-note { font-size:10px; line-height:1.4; margin:0; }
.bgh-home .bgh-grid .bgh-spl-entry { margin:0; grid-column:auto; }
.bgh-home .bgh-grid .bgh-spl-entry::before { content:'♢  SPL'; display:grid; place-items:center; aspect-ratio:2.3; min-height:64px; background:linear-gradient(145deg,#51432b,#252e25); color:#eed07a; font-size:24px; font-weight:750; letter-spacing:.1em; flex-shrink:0; }
@media(max-width:1050px){ .bgh-home .bgh-grid {grid-template-columns:repeat(4,minmax(0,1fr));} }
@media(max-width:820px){ .bgh-home .bgh-grid {grid-template-columns:repeat(3,minmax(0,1fr));} }
@media(max-width:600px){ .bgh-home .bgh-grid {grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px;} .bgh-home .bgh-grid .bgh-card-body {padding:9px;} }
@media(max-width:340px){ .bgh-home .bgh-grid {grid-template-columns:1fr;} }
${end}`;
const a=old.indexOf(start), b=old.indexOf(end);
if((a<0)!==(b<0)|| (a>=0&&b<a)) throw new Error('Incomplete compact CSS block');
const next=a<0?old.trimEnd()+'\n\n'+css+'\n':old.slice(0,a)+css+old.slice(b+end.length);
if(next!==old){if(!existsSync(path+'.pre-compact.bak'))copyFileSync(path,path+'.pre-compact.bak');writeFileSync(path,next);}
console.log('Compact game library updated. Only hub.css changed.');
