import { readFileSync, writeFileSync } from 'node:fs';
const path='apps/web/src/app/App.tsx';
const original=readFileSync(path,'utf8');
if(!original.includes('<SaltPepperLime')||!original.includes('SPL_ROUTE'))throw new Error('Phase 7.1 integration not found. No changes made to App.tsx.');
let app=original.replace(/<a\b[^>]*href=\{PLAYTEST_ROUTE\}[^>]*>\s*Mở bàn chơi thử[^<]*<\/a>/g,'').replace(/<section\b[^>]*className="bgh-spicy-link"[^>]*>[\s\S]*?<\/section>/g,'').replace(/<span>Phase 7\.1<\/span>/g,'<span>Phase 7.2</span>');
if(app!==original)writeFileSync(path,app);
console.log('Phase 7.2: homepage links hidden; old routes retained to avoid breaking dependencies. Review git diff.');
