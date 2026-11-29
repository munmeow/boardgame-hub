import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');const hash=s=>createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
const source='scripts/spl-online-803/',ui='apps/web/src/app/games/salt-pepper-lime/OnlineSPL.tsx',server='apps/server/src/spl-rooms.mjs',test='apps/server/test/spl-management.test.mjs';
const files={[ui]:read(source+'OnlineSPL.tsx'),[server]:read(source+'rooms.mjs'),[test]:read(source+'management.test.mjs')};
const expected={[ui]:['564d3a8cbdd4e98c0f4ab0828432d52af7b6df25695fca6109907e200c5e63f2','27627600a643e94c4e4db2571761a312c51f4ece696a2da295bd696b6d7c6a45'],[server]:['6a48704d530759eacf506d2dace8d1e948a793c6aee19f8a6a73cde2bf23c5f8']};
for(const [f,allowed] of Object.entries(expected)){const old=read(f);if(!allowed.includes(hash(old))&&hash(old)!==hash(files[f]))throw Error(`Unexpected source: ${f}. No changes made. Preserve local edits before updating.`);}
read('apps/server/src/spl-timeline.mjs');read('apps/web/src/app/games/salt-pepper-lime/online-animation.css');
for(const [f,value] of Object.entries(files)){const target=path.join(root,f);fs.mkdirSync(path.dirname(target),{recursive:true});if(fs.existsSync(target)&&hash(read(f))===hash(value))continue;if(fs.existsSync(target)&&!fs.existsSync(target+'.pre803.bak'))fs.copyFileSync(target,target+'.pre803.bak');fs.writeFileSync(target,value);}
console.log('SPL 8.0.3 applied. Restart server and web.');
