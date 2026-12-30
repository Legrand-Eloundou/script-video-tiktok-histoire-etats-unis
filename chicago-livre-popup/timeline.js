// Source unique du minutage. BEAT = 91,2 s / 144 temps.
export const DUR = 91.2, BEAT = DUR / 144;
export const T = [22, 47, 69, 86, 103, 122, 128].map(b => b * BEAT);   // pages tournées
export const CLOSE = [86.15, 87.15], OPEN = [88.45, 89.65];            // le livre se ferme, se rouvre
export const NS = 8;                                                    // doubles pages 0..7
export const RISE = [-9, ...T.map(t => t + .02)];
export const FOLD = [...T.map(t => t - .62), CLOSE[0] - .5];
export const REOPEN = OPEN[1] - .55;                                    // la page 0 se relève
export const spreadAt = t => t >= CLOSE[1] ? 0 : T.filter(x => t >= x - .5).length;
export const TURNS_JACK = [51.44, 52.52, 53.32];                        // « millimètres / encore / et encore »
// sous-titres : [nombre de mots, texte] ; *mot* = jaune
export const CUES = [
 [12, '*600 hommes* ont soulevé une rangée entière d’immeubles à la main.'], [5, 'Avec les gens à l’intérieur.'],
 [11, 'Et le plus fou, c’est que les boutiques sont restées *ouvertes*.'], [3, 'Personne n’a évacué.'],
 [6, 'Et ce n’était que le début,'], [12, 'parce que c’est toute une ville qu’il fallait *sortir de la boue*.'],
 [2, 'Années *1850*.'], [5, 'Chicago explose, mais Chicago *s’enfonce*.'],
 [7, 'La ville est construite sur un *marécage*,'], [5, 'presque au niveau du lac.'],
 [7, 'L’eau stagne, les rues sont des *bourbiers*,'], [5, 'et les maladies se propagent.'],
 [5, 'En 1854, le *choléra* emporte'], [7, 'près de *6 %* des habitants.'],
 [4, 'Il faut des *égouts*.'], [10, 'Problème : le sol est *trop bas* pour les enterrer.'],
 [5, 'Alors un ingénieur, *Ellis Chesbrough*,'], [4, 'propose une idée *délirante*.'],
 [4, 'On ne creuse *pas*.'], [7, 'On pose les égouts *sur* les rues,'], [5, 'on les recouvre de terre,'], [6, 'et on *remonte la ville* par-dessus.'],
 [3, 'La technique ?'], [10, 'Des milliers de *vérins à vis* glissés sous les bâtiments.'],
 [7, 'Au signal, chaque ouvrier tourne ses vis,'], [4, 'tous *en même temps*.'],
 [2, 'Quelques millimètres.'], [3, 'Encore. Et encore.'],
 [5, 'En *1860*, sur Lake Street,'], [8, 'près de *100 mètres* d’immeubles montent d’un bloc.'],
 [3, '*6 000* vérins.'], [4, 'Environ *35 000* tonnes.'], [2, '*5* jours.'], [8, 'Et en bas, les passants font leur *shopping*.'],
 [9, 'L’année suivante, c’est le tour d’un hôtel de luxe,'], [3, 'le *Tremont House*.'], [6, 'Il grimpe de presque *2 mètres*,'], [4, 'avec ses clients dedans.'],
 [9, 'On raconte même que l’un d’eux ne comprenait pas'], [5, 'pourquoi l’escalier de l’entrée'], [4, 'devenait plus *raide* chaque jour.'],
 [6, 'Et les *maisons en bois* ?'], [6, 'On les posait sur des *rouleaux*,'], [8, 'et on les déménageait à travers la ville.'],
 [5, 'Parmi les entrepreneurs du chantier,'], [4, 'un certain *George Pullman*,'], [4, 'futur roi des *wagons-lits*.'],
 [6, 'Alors la prochaine fois qu’on te dit'], [4, 'que c’est *impossible*,'], [5, 'souviens-toi qu’à Chicago, en *1860*…'],
];
export function buildCues(words) {
  let i = 0; const out = CUES.map(([n, text]) => { const w = words.slice(i, i + n); i += n; return { t0: w[0][1], v1: w[n - 1][2], text }; });
  if (i !== words.length) throw new Error(`sous-titres : ${i} mots sur ${words.length}`);
  out.forEach((c, k) => { const nx = out[k + 1]; c.t0 = Math.max(0, c.t0 - .08); c.t1 = nx ? Math.min(nx.t0 - .08, c.v1 + .6) : DUR; if (nx && nx.t0 - .08 - c.t1 < .4) c.t1 = nx.t0 - .08; });
  out[0].t0 = 0; return out;
}
