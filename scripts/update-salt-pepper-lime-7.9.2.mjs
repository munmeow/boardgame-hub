import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'apps/web/src/app/games/salt-pepper-lime');
const file = path.join(dir, 'experience.css');
const old = fs.readFileSync(file, 'utf8');
if (!old.includes('/* SPL 7.9.1 lobby */') || !old.includes('.spl-lobby-difficulty select')) throw new Error('Expected Phase 7.9.1 lobby CSS; no changes made.');
const marker = '/* SPL 7.9.2 difficulty dropdown */';
if (old.includes(marker)) { console.log('Phase 7.9.2 already applied.'); process.exit(0); }
const patch = `
${marker}
/* Same difficulty palette and option-color separation as Abyss Relay. */
.spl.spl-lobby .spl-lobby-columns [data-level="easy"] { --level: #22c55e; }
.spl.spl-lobby .spl-lobby-columns [data-level="normal"] { --level: #38bdf8; }
.spl.spl-lobby .spl-lobby-columns [data-level="hard"] { --level: #f59e0b; }
.spl.spl-lobby .spl-lobby-columns [data-level="expert"] { --level: #ef4444; }
.spl.spl-lobby .spl-lobby-difficulty select {
  display: block;
  min-width: 0;
  max-width: 100%;
  width: 120px;
  min-height: 38px;
  margin: 0;
  padding: 8px 10px;
  border: 1px solid #29475e;
  border-color: color-mix(in srgb, var(--level) 35%, #29475e);
  border-radius: 8px;
  background: #081b2c;
  color: var(--level);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.4;
  cursor: pointer;
}
.spl.spl-lobby .spl-lobby-difficulty select option {
  background: #102638;
  color: #e2e8f0;
}
`;
const backup = file + '.phase791.bak';
if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
fs.writeFileSync(file, old + patch, 'utf8');
console.log('Phase 7.9.2 difficulty dropdown installed.');
