// Source unique du minutage. BEAT = 96 s / 152 temps ; P0 = période des balancements.
export const DUR = 105.5, P0 = 96, BEAT = P0 / 152;
export const T = [...[19, 37, 52, 69, 89, 107, 116].map(b => b * BEAT), 85.08, 89.8, 96.85, 103.3];   // pages tournées ; la dernière ramène à la première
export const RISE = [-9, ...T.map(t => t + .02)];
export const FOLD = T.map(t => t - .62);
export const REOPEN = T[10] - .15;
export const spreadAt = t => T.filter(x => t >= x - .5).length % T.length;
// sous-titres : [nombre de mots, texte] ; *mot* = jaune
export const CUES = [
 [9, 'Sous la rue la plus célèbre de *New York*,'], [6, 'un homme a creusé *un métro*.'], [4, '*En secret !* La nuit !'],
 [12, 'Et le plus fou, c’est que ce métro n’avait *pas de moteur*.'], [7, 'On le poussait avec un *ventilateur géant* !'],
 [5, '1869. Broadway est un *cauchemar*.'], [4, 'Des chevaux, des charrettes,'], [6, 'des *embouteillages* du matin au soir.'],
 [7, '*Alfred Beach*, inventeur et patron de presse,'], [3, 'a une idée.'], [2, 'Passer *dessous*.'],
 [8, 'Problème : il lui faut l’*accord de la ville*,'], [7, 'et il n’est pas sûr de l’avoir.'], [6, 'Alors il demande la permission pour…'], [5, 'un petit *tube à courrier*.'], [5, 'Un tube. Pour des *lettres*.'],
 [8, 'Il loue la cave d’un magasin de vêtements,'], [7, 'et ses ouvriers se mettent à *creuser*.'], [5, '*58 nuits !* À la lanterne.'],
 [5, 'La terre sort en sacs,'], [6, 'sur des chariots aux *roues emmitouflées*,'], [4, 'pour ne réveiller *personne*.'],
 [6, 'Février *1870*, il ouvre les portes.'], [7, 'Et là, New York n’en revient pas.'], [4, 'Des *lustres*. Des *tableaux*.'], [4, 'Un *piano à queue*.'], [7, 'Et une fontaine, avec des *poissons rouges*.'], [5, 'Dans une station de *métro* !'],
 [5, 'Tu montes dans le wagon.'], [9, 'Derrière toi, une énorme *soufflerie à vapeur* se réveille.'], [8, 'Et le *vent* te pousse dans le tunnel !'], [6, 'Au bout, on *inverse* la machine,'], [6, 'et elle te ramène en *t’aspirant*.'], [6, 'Comme du *soda* dans une paille.'],
 [4, '*25 cents* le voyage.'], [7, '*400 000* trajets en un an.'], [7, 'Pour une ligne d’une *centaine de mètres*.'],
 [7, 'Alors pourquoi ce métro *n’existe plus* ?'], [7, 'Beach veut le prolonger jusqu’à *Central Park*.'], [8, 'Mais deux fois, le gouverneur met son *veto*.'],
 [5, '*1873*, enfin, c’est *oui* !'], [7, 'Et la même année, c’est le *krach*.'], [7, 'Le tunnel devient une *cave à vin*,'], [4, 'un *stand de tir*,'], [4, 'puis on le *mure*.'], [3, 'Et on l’*oublie*.'],
 [7, '*1912.* Des ouvriers creusent le nouveau métro.'], [8, 'Un coup de pioche, et le *mur s’ouvre*.'], [6, 'Le *wagon* est encore là !'],
 [8, '*Aujourd’hui*, le nouveau métro a pris sa place.'], [11, 'Mais si tu passes un jour à la station *City Hall*,'], [4, 'pense à *Alfred Beach*.'], [6, 'C’est là que *tout a commencé*.'],
];
export function buildCues(words) {
  let i = 0; const out = CUES.map(([n, text]) => { const w = words.slice(i, i + n); i += n; return { t0: w[0][1], v1: w[n - 1][2], text }; });
  if (i !== words.length) throw new Error(`sous-titres : ${i} mots sur ${words.length}`);
  out.forEach((c, k) => { const nx = out[k + 1]; c.t0 = Math.max(0, c.t0 - .08); c.t1 = nx ? Math.min(nx.t0 - .08, c.v1 + .6) : DUR; if (nx && nx.t0 - .08 - c.t1 < .4) c.t1 = nx.t0 - .08; });
  out[0].t0 = 0; return out;
}
