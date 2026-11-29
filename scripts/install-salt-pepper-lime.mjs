// Run from the Boardgame Hub repository root after extracting this ZIP.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const paths = { app:'apps/web/src/app/App.tsx', web:'apps/web/package.json', root:'package.json', engine:'packages/salt-pepper-lime/package.json', component:'apps/web/src/app/games/salt-pepper-lime/SaltPepperLime.tsx' };
for (const path of Object.values(paths)) if (!existsSync(path)) throw new Error(`Missing ${path}. Extract the ZIP into your repository root.`);
const original = readFileSync(paths.app,'utf8');
const web = JSON.parse(readFileSync(paths.web,'utf8'));
const root = JSON.parse(readFileSync(paths.root,'utf8'));
if (root.name !== 'boardgame-hub' || !root.workspaces?.includes('packages/*') || web.name !== 'web') throw new Error('Unexpected workspace layout; no files modified.');
const dep = '@boardgame-hub/salt-pepper-lime';
let app = original;
function replaceOnce(from,to) {
  const first = app.indexOf(from);
  if (first < 0 || app.indexOf(from,first+from.length) >= 0) throw new Error(`App.tsx has changed since the supported version. Cannot safely match: ${from.slice(0,120)}. No files modified.`);
  app = app.slice(0,first)+to+app.slice(first+from.length);
}
if (!app.includes('import SaltPepperLime from')) {
  replaceOnce('import CardPlaytest from "./games/card-playtest/CardPlaytest";', 'import CardPlaytest from "./games/card-playtest/CardPlaytest";\nimport SaltPepperLime from "./games/salt-pepper-lime/SaltPepperLime";');
  replaceOnce('const PLAYTEST_ROUTE = "#/games/card-playtest";', 'const PLAYTEST_ROUTE = "#/games/card-playtest";\nconst SPL_ROUTE = "#/games/salt-pepper-lime";');
  replaceOnce('const playtest = route === PLAYTEST_ROUTE;', 'const playtest = route === PLAYTEST_ROUTE;\n  const saltPepperLime = route === SPL_ROUTE;');
  replaceOnce('document.title = playtest ?', 'document.title = saltPepperLime ? "Salt, Pepper, Lime | Boardgame Hub" : playtest ?');
  replaceOnce('[online, playing, playtest, spicyAid]', '[online, playing, playtest, spicyAid, saltPepperLime]');
  replaceOnce(') : spicyAid ? (', ') : saltPepperLime ? (\n        <SaltPepperLime />\n      ) : spicyAid ? (');
  const anchor='<a className="bgh-primary bgh-playtest-link" lang="vi" href={PLAYTEST_ROUTE}>';
  replaceOnce(anchor,`<article className="bgh-game-card bgh-spl-entry">
              <div className="bgh-card-body">
                <p className="bgh-eyebrow">BLUFFING · HAND MANAGEMENT</p>
                <h3>Salt, Pepper, Lime</h3>
                <p>Play a card face down, declare its value and flavor, and challenge your rivals.</p>
                <div className="bgh-tags"><span>2–6 players</span><span>Local &amp; bots</span><span>Phase 7.1</span></div>
                <a className="bgh-primary" href={SPL_ROUTE}>Play local</a>
              </div>
            </article>
            ${anchor}`);
} else if (!app.includes('const SPL_ROUTE') || !app.includes('<SaltPepperLime />') || !app.includes('href={SPL_ROUTE}')) {
  throw new Error('Partial SPL integration detected. Review App.tsx before retrying.');
}
web.dependencies ??= {};
web.dependencies[dep]='0.0.0';
web.scripts ??= {};
for (const name of ['predev','prebuild']) {
  const command=`npm run build -w ${dep}`;
  const old=web.scripts[name]??'';
  if (!old.includes(command)) web.scripts[name]=old?`${old} && ${command}`:command;
}
root.scripts ??= {};
root.scripts['test:spl']=`npm test -w ${dep}`;
// All anchors and workspace checks are complete before any file is written.
if(app!==original) writeFileSync(paths.app,app);
writeFileSync(paths.web,JSON.stringify(web,null,2)+'\n');
writeFileSync(paths.root,JSON.stringify(root,null,2)+'\n');
console.log('Salt, Pepper, Lime integrated locally. Next: npm.cmd install --package-lock; npm.cmd run test:spl; npm.cmd run build; npm.cmd run dev');
