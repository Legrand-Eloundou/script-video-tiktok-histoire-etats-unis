// Écrit cues.json (sous-titres à l'écran) à partir de timeline.js
import fs from 'fs'; import { buildCues } from './timeline.js';
const d = new URL('.', import.meta.url), w = JSON.parse(fs.readFileSync(new URL('data/words.json', d)));
fs.writeFileSync(process.argv[2], JSON.stringify(buildCues(w).map(c => ({ t0: c.t0, t1: c.t1, text: c.text.replaceAll('*', '') }))));
