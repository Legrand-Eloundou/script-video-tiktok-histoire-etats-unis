# Welcome to votre passé : charte de la série
Une seule règle : **tout se passe dans le même livre pop-up, sur le même bureau.** `chicago-livre-popup/` sert de modèle à chaque nouvel épisode.

## Ce qui ne change jamais
- Format 1080 × 1920, 24 i/s ; livre bordeaux, couverture « Welcome to votre passé », bureau en noyer.
- Papier découpé à liseré crème, contour brun, couleurs un peu passées (`sat .84` dans `main.js`), personnages adultes à petits yeux ronds.
- Titres : panneaux de carton suspendus en haut (Lilita One). Sous-titres : Fredoka 62 px, crème cerné de brun, mots clés en jaune, centrés vers y = 1410 (`hud.js`).
- Voix Mathieu (ElevenLabs) ; bruits de papier, de page et de livre identiques (`mix.py`) ; son final à −14 LUFS.
- Première image : le livre est déjà ouvert et l'action a commencé. Dernière image = première image.

## Le récit
- Une histoire américaine **marquante**, incroyable mais vraie : l'image la plus forte et la promesse dès la première phrase.
- **Jamais de murmure** (pas de balise `[whispers]`) : voix franche et captivante de bout en bout, surtout au début.
- L'histoire est **complète** : pourquoi ça commence, comment, ce qui bloque, comment ça finit, ce qu'il en reste aujourd'hui.
- La dernière phrase est **terminée**. La boucle se fait par l'image, jamais en coupant la phrase.
- Une relance toutes les 10 à 15 secondes (problème, chiffre fou, retournement). Durée : 1 min 10 à 1 min 45.

## Ce qui change à chaque épisode
- Une double page par grande étape (`pages()` dans `art.js`), un mécanisme pop-up par idée forte, un plan signature.
- La musique, avec d'autres instruments selon l'époque et le lieu.
- La lumière et la palette : gaies par défaut ; gris-brun, lampe baissée et presque silence pour les morts et les drames. Jamais de gag sur les victimes.

## Refaire un épisode
1. Script → voix ElevenLabs avec minutage des mots → `data/words.json`.
2. `timeline.js` : pages calées sur la voix, sous-titres.
3. `art.js` : décors et personnages (réutiliser `figure`, `facade`, `house`, `lamppost`, `cloud`…). `main.js` : mécanismes et caméra.
4. `mix.py` : musique. Puis `sh build.sh` (`sh build.sh son` pour ne refaire que le son).

## Description TikTok
- **Toujours ces 5 hashtags, dans cet ordre, sur chaque vidéo :** `#histoire #etatsunis #histoirevraie #culturegenerale #apprendresurtiktok`
- Aucun autre hashtag : l'application TikTok en accepte 5 au maximum par publication.
- Les mots propres à l'épisode (ville, personnage, année, sujet) s'écrivent dans la phrase de la description : ils servent à la recherche TikTok.
