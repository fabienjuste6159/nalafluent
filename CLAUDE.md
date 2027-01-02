# NalaFluent : cahier des charges (jeu d'anglais 4e-3e)

Ce fichier est lu par Claude Code à chaque session. Il reprend le cahier des charges du projet.

## Objectif et contraintes

Construire NalaFluent, un jeu web gratuit qui aide un élève de 4e-3e à progresser en anglais avec 15 à 20 minutes de pratique par jour, guidé par un avatar dessiné qui lui parle en anglais.

**Public :** collégiens de 13 à 15 ans, niveau visé A2 en fin de 3e (B1 pour les meilleurs). Utilisation surtout sur téléphone, iPhone compris.

**Contraintes non négociables :**

- **Gratuit à 100 %** : aucun abonnement, aucune API payante, aucun service tiers payant, ni pour le développement ni pour l'usage.
- **Accessible directement** : on ouvre un lien et ça marche. Pas de compte, pas de connexion, pas d'App Store.
- **Installable sur l'écran d'accueil** (PWA) pour s'ouvrir comme une vraie application, en plein écran.
- **Fonctionne hors connexion** une fois chargée.
- **Aucune donnée envoyée sur un serveur** : tout reste dans le téléphone de l'élève.
- **Interface en français**, contenu d'apprentissage en anglais.

**Hors périmètre :** application native iOS ou Android, comptes utilisateurs, conversation libre avec une IA, avatar réaliste ou vidéo.

**Principe directeur : simple et interactif.** En cas de doute, on choisit toujours la solution la plus simple.

- Une seule action principale par écran, un gros bouton.
- L'élève est dans un exercice en 2 appuis maximum après l'ouverture.
- Pas de texte long : 2 lignes maximum avant d'agir.
- Chaque appui produit une réaction : l'avatar parle, bouge, des points s'affichent.
- Peu d'écrans : Accueil, Séance, Défis, Progression, Réglages (plus, depuis la v5, les accessoires de Nala, ouverts depuis l'accueil ou Progrès).

## Stack technique et hébergement

L'application est un site statique en HTML, CSS et JavaScript, sans framework et sans étape de compilation, hébergé gratuitement sur GitHub Pages.

**Pourquoi ce choix :** rien à installer pour la faire tourner, rien à payer, facile à modifier plus tard avec Claude Code, et assez léger pour se charger vite sur un téléphone.

| Élément | Choix | Remarque |
|---|---|---|
| Langages | HTML, CSS, JavaScript (modules ES) | Pas de React, pas de npm obligatoire |
| Hébergement | GitHub Pages, dépôt public | Gratuit. Alternative : Cloudflare Pages (gratuit, accepte un dépôt privé) ou Netlify (gratuit, dépôt privé ou simple glisser-déposer) |
| Installation | PWA : `manifest.json` + service worker | Icône sur l'écran d'accueil, plein écran, hors connexion |
| Voix de l'avatar | Web Speech API, `speechSynthesis` | Gratuit, intégré au téléphone, voix `en-GB` ou `en-US` |
| Écoute de l'élève | Web Speech API, `SpeechRecognition` | Optionnel, désactivé proprement si non supporté (iPhone surtout) |
| Sauvegarde | `localStorage` | Toujours dans un `try/catch` |
| Avatar | SVG inline animé en CSS | Aucune image externe |

**Structure de dossiers attendue :**

```
/
├── index.html
├── manifest.json
├── sw.js                  service worker (cache hors connexion)
├── tests.html             tests intégrés (ouvrir dans le navigateur)
├── icons/                 icônes 192 et 512 px + apple-touch-icon 180 px
├── css/style.css
├── js/
│   ├── app.js             navigation entre écrans
│   ├── avatar.js          états, animations, voix de Nala
│   ├── nala-svg.js        dessin de Nala (style A)
│   ├── accessories.js     dessins des accessoires de Nala (v5)
│   ├── speech.js          synthèse et reconnaissance vocale
│   ├── storage.js         sauvegarde, export / import
│   ├── srs.js             répétition espacée (boîtes de Leitner)
│   ├── levels.js          niveaux du jeu (1 à 10), défi du niveau
│   └── modules/
│       ├── verbs.js       questions sur les verbes irréguliers
│       ├── vocab.js       exercices de vocabulaire (v2)
│       ├── session.js     séance du jour : conversation, phrases, mots et verbes mélangés
│       ├── challenges.js  défis hors appli (défi du jour, de la semaine, Idées)
│       ├── progress.js    écran Progression
│       ├── settings.js    écran Réglages (voix, installation, code de sauvegarde, à propos)
│       ├── grammar.js     exercices de grammaire et phrases (v3)
│       ├── talk.js        conversation : répondre à Nala (janvier 2027)
│       └── rewards.js     accessoires de Nala et badges (v5)
└── data/
    ├── verbs.json
    ├── challenges.json
    ├── vocab.json         (v2 : 20 thèmes, 869 mots, relus)
    ├── levels.json        les 10 niveaux : verbes, thèmes, chapitre de grammaire, scènes de conversation
    ├── grammar.json       (v3 : les 10 chapitres, 300 phrases relues)
    └── conversation.json  (janvier 2027 : 20 scènes, 200 échanges relus)
```

**Points spécifiques à l'iPhone :**

- Ajouter les balises `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` et `apple-touch-icon`, sinon l'installation sur l'écran d'accueil est moins propre.
- Safari peut effacer les données d'un site non installé après quelques jours sans visite. L'app doit inviter l'élève à l'installer sur l'écran d'accueil et proposer un export de sa progression. L'app demande aussi au navigateur de conserver ses données (`navigator.storage.persist()`).
- La voix ne peut démarrer qu'après un appui de l'utilisateur : le premier écran a donc un bouton « Commencer ».

## Fonctionnalités

La v1 contient deux modules : le quiz des verbes irréguliers avec l'avatar qui parle, et des défis d'anglais à faire en dehors de l'appli. Les autres modules viennent ensuite, un par un.

### Version 1 : verbes irréguliers

- **Écran d'accueil** : l'avatar salue l'élève, affiche sa série de jours consécutifs, ses points et un bouton « Séance du jour ».
- **Séance du jour** : 10 questions, environ 5 minutes. Depuis la v2, elle mélange verbes et mots (voir Version 2). Les verbes ratés reviennent en priorité. Depuis la conversation (janvier 2027), 1 place pour les verbes par séance (3 au départ, puis 2), pour laisser la place à la pratique : ils reviendront dans des phrases (étape 3 de « Pratique et immersion »). Exception : la toute première séance ne prend que des nouveautés du niveau 1 pour démarrer (3 échanges, 3 phrases, 3 mots et 1 verbe). S'il manque des verbes à réviser, la séance se complète avec des verbes déjà vus (une bonne réponse ne les fait pas monter de boîte). Un verbe nouveau est d'abord posé en QCM ou à l'écoute, jamais en saisie.
- **Trois types de questions**, mélangés :
    1. Saisie : « *prendre* → base, prétérit, participe passé ? » (3 champs)
    2. QCM : « Prétérit de *to go* ? » avec 4 propositions dont des pièges réalistes (*goed*, *gone*, *wented*)
    3. Écoute : l'avatar prononce une forme, l'élève choisit le verbe entendu
- **Correction immédiate** : l'avatar réagit (content ou encourageant), prononce la bonne réponse et l'affiche.
- **Tolérance de saisie** : ignorer majuscules et espaces en trop, accepter « to » devant la base (*to take*). Accepter les doubles formes reconnues (*learnt / learned*, *dreamt / dreamed*, *got / gotten*).
- **Répétition espacée** par boîtes de Leitner (5 boîtes) : bonne réponse = boîte suivante, erreur = retour en boîte 1. Rythme de révision : boîte 1 à chaque séance, boîte 2 tous les 2 jours, boîte 3 tous les 4 jours, boîte 4 chaque semaine, boîte 5 toutes les 2 semaines.
- **Pas de mode « Liste »** : retiré en décembre 2026, à la demande du propriétaire. NalaFluent est un jeu, pas un livre de consultation : les verbes et les mots s'apprennent par les exercices et leur correction.
- **Progression** : ce qui est maîtrisé (arrivé en boîte 5) sur le total, une jauge par partie depuis janvier 2027 (Conversation, Grammaire, Vocabulaire, Conjugaison), série de jours (un jour compte dès qu'une séance est terminée), points.
- **Export / import de la progression** sous forme de code à copier-coller, pour ne rien perdre en changeant de téléphone.
- **Réglages** : voix britannique ou américaine, vitesse de la voix, son activé ou non.

### Version 1 : défis hors appli

L'essentiel des progrès se fait en dehors de l'appli, en écoutant et en lisant de l'anglais. L'appli sert à donner l'idée, à rappeler et à récompenser.

- **Défi du jour** : chaque jour, l'avatar propose un défi sur une carte, après la séance de verbes. Deux boutons : « Fait ! » (points + célébration de l'avatar) et « Autre défi ».
- **Sur l'honneur** : aucune vérification, l'élève coche lui-même. Pas de pénalité si le défi n'est pas fait.
- **Défi de la semaine** : un défi plus long en parallèle, par exemple « Passe ton téléphone en anglais pendant 7 jours ».
- **Écran Idées** : une page de conseils courts, lisibles en 10 secondes chacun, avec les ressources ci-dessous.
- Les défis sont stockés dans `data/challenges.json`, avec un texte, une durée, un nombre de points et un type (`day` ou `week`). Nouveau défi du jour chaque jour, nouveau défi de la semaine chaque lundi. Un défi validé donne ses points une seule fois.
- Navigation : une barre d'onglets en bas (Accueil, Défis, Progrès, Réglages), cachée pendant la séance. Un point rose sur « Défis » rappelle le défi du jour une fois la séance faite.

**Exemples de défis à intégrer :**

| Défi | Durée | Points |
|---|---|---|
| Regarde une vidéo YouTube en anglais sur un sujet que tu aimes, sous-titres en anglais | 10 min | 20 |
| Regarde un épisode de série en VO avec sous-titres anglais, pas français | 20-40 min | 40 |
| Écoute une chanson en anglais en lisant les paroles | 5 min | 10 |
| Note 5 mots nouveaux entendus dans une vidéo et cherche leur sens | 10 min | 20 |
| Lis 2 pages d'un livre simplifié, d'une BD ou d'un manga en anglais | 15 min | 30 |
| Raconte ta journée à voix haute en anglais pendant 1 minute | 2 min | 15 |
| Écris 3 phrases en anglais sur ton week-end | 5 min | 15 |
| Joue à un jeu vidéo avec la langue réglée en anglais | 20 min | 20 |
| Passe ton téléphone en anglais pendant 7 jours (défi de la semaine) | 7 jours | 100 |
| Regarde un film en entier en anglais, avec les sous-titres en anglais (défi de la semaine, ajouté) | 1 à 2 h | 80 |
| Écris 2 phrases en anglais chaque soir dans un carnet, pendant 7 jours (défi de la semaine, ajouté) | 7 jours | 80 |
| Regarde 3 vidéos d'une chaîne pour apprendre l'anglais dans la semaine (défi de la semaine, ajouté) | 7 jours | 60 |

**Contenu de l'écran Idées :**

- Mets les sous-titres **en anglais**, pas en français : c'est là que tu apprends.
- Comment activer les sous-titres anglais sur YouTube et sur une plateforme de séries, en 3 étapes illustrées.
- Chaînes YouTube pour progresser : BBC Learning English, Easy English. Ensuite, des youtubeurs anglophones sur tes passions (jeux vidéo, sport, cuisine…).
- Livres simplifiés par niveau : Penguin Readers et Oxford Bookworms, niveaux 1 à 3.
- Mieux vaut 10 minutes chaque jour qu'une heure le dimanche.
- Les liens s'ouvrent dans le navigateur, hors de l'appli. Un parent vérifie la liste des chaînes avant la mise en ligne.

### Version 2 : vocabulaire (décembre 2026)

**Que des exercices** (choix du propriétaire) : pas de liste de mots ni de cartes à lire, comme pour les verbes. L'élève découvre chaque mot par une question, et la correction lui montre le mot, sa traduction et la phrase d'exemple.

- **Dans la séance du jour**, toujours un seul bouton : 10 questions mélangées, dans un ordre tiré au hasard. Depuis la conversation (janvier 2027) : 1 place pour les verbes, 3 pour les échanges avec Nala, 3 pour les phrases de grammaire, le reste pour les mots (au moins 3). Dans ses places, chaque sorte passe d'abord ses révisions, puis au plus 3 nouveautés. La place restante va aux révisions en attente, puis à des compléments déjà vus (les plus fragiles d'abord, une sorte après l'autre), puis à des nouveautés. Le choix est dans `pickDaily` et `dailyPools` (`js/srs.js`).
- **Thème par thème** : les mots nouveaux arrivent dans l'ordre des thèmes de `data/vocab.json`, d'abord les mots de niveau 1 de chaque thème, puis ceux de niveau 2. Le thème s'affiche en petit au-dessus de la question.
- **Sept types de questions**, dont trois dans la phrase d'exemple du mot (janvier 2027, voir « Pratique et immersion ») :
    1. « Que veut dire *kitchen* ? » : le mot anglais est écrit et dit par Nala, 4 traductions au choix
    2. « Comment dit-on *la cuisine* en anglais ? » : 4 mots anglais au choix
    3. Écoute : Nala dit le mot sans l'écrire, l'élève choisit sa traduction
    4. Saisie : « Écris *la cuisine* en anglais »
    5. Phrase à compléter : la phrase d'exemple avec un trou et le mot français en indice (*My ____ (la chambre) is very messy.*), 4 mots anglais au choix
    6. Phrase à reconstruire : Nala dit la phrase d'exemple sans l'écrire, l'élève la remet en ordre avec les étiquettes
    7. Répète après Nala : Nala dit la phrase d'exemple sans l'écrire, l'élève la répète à voix haute (au micro si un parent l'a activé, sinon il regarde la phrase et se note)
- **Un mot nouveau** est toujours posé en « Que veut dire… ? » : on le voit et on l'entend avant de devoir l'écrire.
- **Pièges** : des mots du même thème et de même nature (un verbe parmi des verbes, un nom parmi des noms), jamais une autre bonne réponse.
- **Mots longs** : quand un mot est plus large qu'un bouton (*cyberharcèlement*, *remboursement*), les 4 propositions passent ensemble en plus petit, jusqu'aux trois quarts (`fitOptions` dans `js/modules/vocab.js`). Au-delà, le mot se coupe avec un tiret (`hyphens: auto`). Un « (e) » peut passer à la ligne seul.
- **Tolérance de saisie** : ignorer majuscules, espaces en trop, tirets, points, points d'exclamation et d'interrogation et apostrophes (*Happy birthday!*), accepter l'article ou « to » au début (*the kitchen*, *to cook*) et les formes de `alt`. Pas de tolérance singulier / pluriel : *short* pour « le short » est justement l'erreur à corriger.
- **Écoute** : pas de sigle (*CV*, *PE*) ni de mot qui se prononce comme un autre mot de la liste (*board* / *bored*, *Wales* / *whales* : liste `HOMOPHONES` dans `js/modules/vocab.js`, à compléter quand on ajoute des mots). Avec la voix américaine, *ant* et *aunt* se prononcent pareil : c'est pour ça que *ant* n'est pas dans la liste.
- **Correction** : Nala dit le mot puis la phrase d'exemple (la phrase seule après une question dans la phrase). La remarque du mot (`note`, faux amis) s'affiche dessous.
- **Progression** : mots maîtrisés sur le total (869) et thème en cours. Sur l'accueil, « maîtrisés » compte les verbes, les mots, les phrases (depuis la v3) et les échanges (depuis janvier 2027). Les mots sont sauvegardés dans `vocab` (même format de fiche que `verbs`).

### Version 3 : grammaire et phrases (décembre 2026)

**Que des exercices**, comme le reste : pas de leçon à lire. Chaque chapitre a un rappel de 3 lignes, mais l'élève n'en voit qu'une à la fois : la ligne utile à la phrase, ou une remarque propre à la phrase (`tip`).

- **Un chapitre par niveau**, dans `data/grammar.json`, 30 phrases chacun. Les 10 chapitres sont faits : le présent, les questions, les quantités, le passé, le futur, comparer, pouvoir et devoir, le present perfect, si… et *would*, le passif. Les phrases parlent des thèmes du niveau (la maison et la famille au niveau 1, la météo et les vêtements au niveau 4…).
- **Dans la séance du jour** : 3 places sur 10 (voir Version 2), au plus 3 phrases nouvelles. Dans un niveau, les phrases arrivent règle par règle (d'abord la ligne 1 du rappel).
- **Quatre types d'exercices** :
    1. Phrase à trou : la phrase anglaise avec un blanc et sa traduction, 4 propositions
    2. Saisie : la même phrase à trou, l'élève écrit ce qui manque. Le verbe à conjuguer est donné entre parenthèses (*My sister ____ (play) the piano*)
    3. Étiquettes : la traduction française, l'élève remet les mots anglais dans l'ordre en les touchant. En révision, une étiquette piège en plus (une forme fausse, *play* pour *plays*), à laisser de côté
    4. Écoute : Nala dit la phrase sans l'écrire, l'élève la reconstruit avec les étiquettes
- **Une phrase nouvelle** est toujours posée en phrase à trou, avec sa ligne de rappel au-dessus des propositions.
- **En révision** (janvier 2027), surtout des phrases à construire : « Dis-le en anglais » (voir Version 4), puis écoute 25 %, étiquettes 35 %, saisie 25 %, trou 15 % (`gramQuestion`).
- **Correction** : la phrase entière et sa traduction, dites par Nala. Après une erreur, la ligne de rappel s'affiche dessous. Le trou se remplit avec la bonne réponse.
- **Étiquettes** : sans ponctuation, première lettre en minuscule pour ne pas trahir le premier mot, sauf *I* et les noms propres de `KEEP_CAPS` (`js/modules/grammar.js`, à compléter quand une phrase, ou une phrase d'exemple de mot, commence par un nouveau nom propre : vérifié dans `tests.html`). Une phrase de plus de 10 mots n'est pas proposée en étiquettes. Chaque étiquette fait au moins 44 px de large, même *a*.
- **Ordres acceptés** : la phrase, ses autres ordres justes donnés dans `orders`, et la phrase avec son complément de temps devant (*Every day my sister plays the piano*, *Two days ago I lost my phone* : motif `TIME_END`, qui reconnaît *every*, *last*, *next* ou *this* + un moment, *on Saturday*, *yesterday*, *tomorrow*, *… ago*, etc.). Pas pour les questions, ni quand le complément dépend du mot d'avant (*since last week*, *than last year*).
- **Tolérance de saisie** : ignorer majuscules, espaces en trop et point final. Les formes longues (*does not* pour *doesn't*, *cannot* pour *can't*, *I will* pour *I'll*) sont ajoutées par le générateur, sauf là où elles seraient fausses (*Why do not you…*). Les autres bonnes réponses sont dans `alt` (*What* pour *Which*).
- **Écoute** : pas pour une phrase marquée `"listen": false` (*Shh!*, mal lu par la voix).
- **Progrès** : phrases maîtrisées sur le total. Sauvegarde dans `gram` (même format de fiche que `verbs`).

Format dans `data/grammar.json` :

```json
{ "chapters": [ { "id": "present", "title": "Le présent", "rule": ["ligne 1", "ligne 2", "ligne 3"], "items": [
  { "id": "pres-01", "en": "My sister plays the piano every day.", "fr": "Ma sœur joue du piano tous les jours.",
    "gap": "plays", "wrong": ["play", "playing", "are playing"], "rule": 0, "hint": "play" }
] } ] }
```

`id` : stable, il sert de clé de sauvegarde, ne jamais le changer ni le réutiliser. `id` du chapitre : celui du champ `grammar` de `levels.json`. `gap` : le morceau à trouver, présent une seule fois dans la phrase. `wrong` : 3 pièges, des erreurs réalistes et jamais une autre bonne réponse dans le contexte (la traduction est affichée). `rule` : numéro de la ligne du rappel (0 à 2). Facultatifs : `hint` (verbe entre parenthèses pour la saisie), `alt`, `tip`, `orders`, `listen`.

**Générateur :** les phrases sont écrites dans un script Python (dans le bloc-notes de session de Claude Code, pas dans le dépôt) qui vérifie tout avant d'écrire le JSON : trou présent une seule fois, 3 pièges différents, aucun piège égal à une bonne réponse, 12 mots au plus, rappel de 3 lignes de 100 signes au plus, majuscules au milieu d'une phrase limitées aux noms propres connus, autres ordres avec les mêmes mots, orthographe anglaise et française (correcteur `pyspellchecker`). Les noms propres connus sont ceux de `KEEP_CAPS`, lus dans `js/modules/grammar.js`. `tests.html` refait ces vérifications sur le fichier en ligne. Le bloc-notes peut être effacé : `data/grammar.json` fait foi, et une petite correction peut s'y faire directement, `tests.html` revérifie tout.

### Version 4 : parler (décembre 2026)

**Dis-le en anglais** : un exercice de plus pour les phrases de grammaire. Nala montre la phrase en français, l'élève la dit en anglais.

- **Quand** : environ une révision de phrase sur quatre (`SPEAK_SHARE` dans `js/modules/grammar.js`), soit à peu près une question par séance. Jamais pour une phrase nouvelle, ni pour une phrase marquée `"listen": false`, ni dans le défi du niveau (l'élève s'y noterait lui-même).
- **Sans micro** (réglage par défaut) : l'élève dit la phrase à voix haute, touche « Écouter la réponse », Nala dit la phrase et l'affiche, puis l'élève se note : « Oui » ou « Pas tout à fait ». Sur l'honneur, comme les défis.
- **Avec le micro** : un gros bouton micro. Si Nala reconnaît la phrase, c'est juste tout de suite (« Nala t'a bien compris ! »). Sinon, la réponse s'affiche avec « Nala a entendu : « … » », et l'élève se note lui-même : le micro se trompe parfois, l'élève n'est pas puni pour ça. Rien entendu : on peut retoucher le micro. Micro bloqué, absent ou sans internet : un message, puis l'exercice continue sans micro jusqu'au prochain lancement de l'appli.
- **Comparaison** (`speechMatch`, testée dans `tests.html`) : les deux textes sont ramenés aux mêmes mots (*I will* pour *I'll*, *8:00* pour *eight o'clock*, chiffres, orthographe américaine du micro : *favorite*, *Mom*). Juste si la phrase (ou un autre ordre accepté) est retrouvée avec au plus 1 mot de différence jusqu'à 7 mots, 2 au-delà, et le morceau à trouver (`gap`, ou une forme de `alt`) tel quel : *My sister play the piano* est refusé. Le micro propose plusieurs transcriptions, on les essaie toutes.
- **« Je ne peux pas parler maintenant »** (dans le bus, en classe) : la question devient une phrase à trou, et plus aucun exercice à voix haute jusqu'au lendemain (`noSpeak` dans la sauvegarde).
- **Réglages, panneau Parler** : « Exercices à voix haute » (activé par défaut) et « Micro (pour un parent) », coupé par défaut. Le micro ne s'active qu'après la phrase d'explication (*la voix est envoyée à Google ou à Apple, il faut internet*), affichée sous l'interrupteur et redemandée dans une fenêtre de confirmation. Un bouton « Tester le micro » fait demander l'autorisation par le téléphone et montre ce que Nala a entendu. Le navigateur ne connaît pas le micro : le panneau le dit, l'élève se note lui-même.
- **Code** : écoute dans `js/speech.js` (`listenOnce`, `stopListening`, `micMessage`), exercice dans `js/modules/grammar.js` (`showSpeak`). L'écoute s'arrête quand on quitte la question ou la séance, et ce qui a été entendu est alors jeté.
- **iPhone** : la reconnaissance marche dans Safari, souvent pas dans l'appli installée sur l'écran d'accueil (erreur `service-not-allowed`, message prévu). Après le micro, la voix de Nala peut sortir moins fort : à vérifier sur le téléphone.
- **Répondre à Nala** : fait avec la conversation (janvier 2027) : la réponse est prévue, l'élève la dit (« Réponds à voix haute »). Une réponse libre reste impossible à vérifier sans IA.

### Pratique et immersion (janvier 2027)

**Demande du propriétaire :** mettre en avant l'apprentissage et la formulation de phrases, la mise en pratique surtout, dans un ordre aléatoire. Un anglais d'immersion, de tous les jours, pas seulement scolaire.

**Plan validé, en 3 étapes :**

1. **Fait : les mots dans leur phrase, et une séance rééquilibrée.** Un mot déjà vu se travaille surtout dans sa phrase d'exemple (types 5 à 7 de la Version 2) : à compléter 35 %, à reconstruire 20 %, à répéter 10 %, sinon saisie, écoute et QCM (`wordQuestion` dans `js/modules/vocab.js`). Le mot nouveau reste d'abord posé en « Que veut dire… ? ». La séance passe à 2 verbes, 4 phrases et 4 mots, dans un ordre aléatoire.
    - **Phrase à compléter** : seulement si le mot est écrit tel quel dans sa phrase (`wordInExample`), soit 774 mots sur 869. Les autres (*rooms*, *children*, *failed*) gardent les autres exercices. Les 4 propositions sont sans « to » ni article (`contextOptions`), même nature que le mot. L'indice français reste collé au trou mais peut passer à la ligne.
    - **Phrase à reconstruire** : les 869 phrases d'exemple tiennent en 3 à 10 étiquettes, sans étiquette piège. Pas de traduction affichée : on reconstruit ce qu'on entend.
    - **Répète après Nala** : la phrase n'est pas affichée avant la réponse. Au micro, juste si la phrase est reconnue avec le mot dedans (`speechMatch`, tolérance de la Version 4). Comme « Dis-le en anglais » : pas dans le défi du niveau, pas avec « Exercices à voix haute » coupé, et « Je ne peux pas parler maintenant » donne la même phrase à compléter ou à reconstruire. Elle compte pour le badge « À voix haute ».
    - **Correction** : Nala redit la phrase seule (le mot y est déjà), la correction montre le mot, sa traduction et la phrase.
    - **Code** : l'exercice à voix haute est commun aux phrases et aux mots (`speakExercise` dans `js/modules/grammar.js`), les étiquettes aussi (`showTiles`). `#question` porte `data-q` (`word:context`, `gram:order`…), pour le style et les contrôles automatiques.
2. **Fait : Conversation.** Voir la section « Conversation » ci-dessous. La séance passe à 3 échanges, 3 phrases, 3 mots et 1 verbe. Progrès montre une jauge par partie (Conversation, Grammaire, Vocabulaire, Conjugaison), sans menu en plus.
3. **À faire : les verbes irréguliers dans des phrases** (*Yesterday I ___ (go) to the cinema*), moins de tableaux base / prétérit / participe.

Limite connue : sans IA, pas de conversation libre ; les réponses sont prévues, mais l'élève les choisit, les construit et les dit lui-même.

### Conversation (janvier 2027)

**Nala parle comme une amie anglaise**, l'élève lui répond. Des situations de tous les jours (faire connaissance, au café, demander son chemin, la santé, les séries et les jeux, les fêtes…), un anglais naturel et britannique (*No worries*, *Sounds good!*, *I'm into hip-hop*, *Can I have a go?*), pas un anglais de manuel.

- **Contenu** : `data/conversation.json`, 20 scènes de 10 échanges, 2 scènes par niveau (champ `talk` de `levels.json`), avec la grammaire et les thèmes du niveau (le passé au niveau 4 : *What did you do at the weekend?*). Les réponses fausses sont les erreurs typiques des francophones : *I have fourteen years*, *I go well*, *Enchanted!*, *It makes cold*, *You have reason*, *Me too* pour *You too*.
- **Dans la séance du jour** : 3 places sur 10, au plus 3 échanges nouveaux. Dans un niveau, scène par scène (d'abord « Faire connaissance »), au hasard dans la scène.
- **Quatre types d'exercices** (`talkQuestion` dans `js/modules/talk.js`) :
    1. Réponds à Nala : sa réplique écrite dans une bulle de messagerie, 4 réponses l'une sous l'autre. « Voir en français » montre le sens de la réplique
    2. Écoute Nala et réponds-lui : la réplique n'est pas écrite, 4 réponses
    3. Réponds avec les étiquettes : la réplique et le sens de la réponse en français, l'élève construit la réponse (sans étiquette piège)
    4. Réponds à voix haute : la réplique et le sens de la réponse, l'élève la dit (au micro si un parent l'a activé, sinon il écoute Nala et se note)
- **Un échange nouveau** est toujours posé en « Réponds à Nala ». En révision : à voix haute 30 % (si « Exercices à voix haute » est activé, jamais dans le défi du niveau), puis étiquettes 40 %, écoute 35 %, choix 25 %.
- **Correction** : Nala dit la bonne réponse, qui s'affiche avec son sens en français. La remarque (`tip`) s'affiche après une erreur et toujours pour un échange nouveau. La réplique de Nala reste écrite, avec sa traduction dessous.
- **Au micro** (`speechMatch` avec `near`) : juste si Nala entend la réponse ou une autre réponse juste (`alt`), à la tolérance de la Version 4, et plus près d'elle que de chaque réponse fausse : *I habit in a small town in France* est refusé même s'il n'y a qu'un mot de différence. Une réponse fausse qui se dit comme une bonne (*Yes, it's!* et *Yes, it is!*) ne compte pas : le micro ne peut pas les distinguer.
- **« Je ne peux pas parler maintenant »** : le même échange en étiquettes (ou au choix), qui ne compte pas pour le badge « À voix haute ». Une réponse bien dite y compte.
- **Sauvegarde** dans `talk` (même format de fiche que `verbs`).

Format dans `data/conversation.json` :

```json
{ "scenes": [ { "id": "hello", "title": "Faire connaissance", "items": [
  { "id": "hello-03", "nala": "How old are you?", "nalaFr": "Tu as quel âge ?",
    "reply": "I'm fourteen.", "fr": "J'ai quatorze ans.",
    "wrong": ["I have fourteen years.", "I'm fourteen years.", "I'm fine, thanks."],
    "tip": "En anglais, on « est » son âge : I'm fourteen, ou I'm fourteen years old.",
    "alt": ["I'm fourteen years old."] }
] } ] }
```

`id` : stable, clé de sauvegarde, préfixé par la scène, ne jamais le changer ni le réutiliser. `id` de scène : celui du champ `talk` de `levels.json`, les scènes dans l'ordre des niveaux. `reply` : 10 mots au plus (étiquettes), ponctuation finale, majuscules au milieu limitées aux noms propres de `KEEP_CAPS`. `wrong` : 3 réponses fausses différentes, jamais une autre bonne réponse. Facultatifs : `tip` (110 signes au plus), `alt` (autres réponses justes, acceptées au micro), `orders` (autres ordres justes des mêmes mots), `listen: false` (réplique mal lue par la voix : ni écoute ni voix haute).

**Générateur :** comme pour la grammaire, un script Python du bloc-notes de session écrit les échanges et vérifie tout avant d'écrire le JSON (orthographe anglaise et française au correcteur, 10 échanges par scène, pièges, longueur, majuscules, ordres, remarques). `tests.html` refait ces vérifications, et vérifie qu'au micro chaque bonne réponse est reconnue et chaque réponse fausse refusée. `data/conversation.json` fait foi.

### Version 5 : récompenses (décembre 2026)

**Des accessoires pour Nala et des badges**, gagnés en jouant. Les points ne se dépensent pas : un accessoire débloqué l'est pour toujours, rien à acheter ni à perdre.

- **12 accessoires**, débloqués par le total des points (`js/accessories.js`, rangés par points). Le premier arrive après la première séance, le dernier vers 3 mois de jeu quotidien (100 à 150 points par jour).

| Points | Accessoire | Nala dit |
|---|---|---|
| 50 | le nœud rose | *bow* |
| 300 | les lunettes rondes | *glasses* |
| 600 | le bandana | *bandana* |
| 1 000 | la casquette | *cap* |
| 1 500 | les lunettes de soleil | *sunglasses* |
| 2 000 | le nœud papillon | *bow tie* |
| 3 000 | le bonnet | *woolly hat* |
| 4 000 | les lunettes cœur | *heart glasses* |
| 5 000 | le chapeau de fête | *party hat* |
| 6 500 | le chapeau haut-de-forme | *top hat* |
| 8 000 | la médaille d'or | *gold medal* |
| 10 000 | la couronne | *crown* |

- **Porter** : un accessoire par emplacement (tête, yeux, cou), mis d'un appui, retiré d'un deuxième. Nala le dit en anglais (*Do you like my cap?*). La tenue reste sur Nala partout, séance comprise.
- **Où** : le cintre à droite de Nala sur l'accueil, la carte « Les accessoires de Nala » dans Progrès, et la fin de séance (« Nouveau pour Nala : … », bouton « Lui mettre »). L'écran des accessoires est rattaché à l'onglet Progrès.
- **12 badges** (`BADGES` dans `js/modules/rewards.js`) : première séance, 3, 7 et 30 jours de suite, sans faute, 20 phrases dites à voix haute, un défi hors appli, un défi de la semaine, 25 verbes maîtrisés, 100 mots maîtrisés, niveau A2 (niveau 4), parcours terminé. Gagnés une seule fois, avec leur date, et gardés même si la série s'arrête. Dans Progrès : en couleur ceux gagnés, en gris les autres avec ce qu'il faut faire.
- **Nouveautés** : un point rose sur le cintre (nouvel accessoire) et sur l'onglet Progrès (nouveau badge), qui disparaît une fois l'écran ouvert. Un défi réussi qui débloque quelque chose : Nala le dit dans ses félicitations.
- **Élève qui jouait avant la v5** : ses accessoires et badges déjà mérités lui sont donnés à l'ouverture, sans fanfare, signalés par le point rose.
- **Dessin** : même style que Nala (contour `#2b1d14`). Les accessoires se placent dans les groupes vides de `js/nala-svg.js` : `acc-under` (sous le collier), `acc-neck`, et dans la tête `acc-eyes` et `acc-head`, pour bouger avec elle. `avatar.wear()` les remplit.
- **Sauvegarde** : `outfit` (accessoire porté par emplacement), `badges` (date de chaque badge), `seenItems` et `seenBadges` (pour le point rose), `spoken` (phrases dites à voix haute).

### Niveaux (décembre 2026)

**Objectif du propriétaire :** arriver à parler et à s'exercer comme dans une appli de langues par niveaux : des exercices courts, des phrases à construire, à écouter et à dire. S'il manque un thème ou une partie pour y arriver, on l'ajoute. On reprend le principe de ce type d'appli, pas son nom ni son look : NalaFluent garde Nala et son propre style.

10 niveaux, de A1 à B1, dans `data/levels.json`. Chaque niveau réunit un chapitre de grammaire, deux thèmes de vocabulaire, deux scènes de conversation (janvier 2027) et des verbes irréguliers (les 52 essentiels sur les niveaux 1 à 5, les 39 autres sur les niveaux 6 à 10).

| Niveau | Grammaire | Thèmes | Conversation |
|---|---|---|---|
| 1 · A1 | Le présent | La maison, la famille | Faire connaissance, À la maison |
| 2 · A1 | Les questions | L'école, la journée type | Au collège, Ma journée |
| 3 · A1 | Les quantités (*some, any, much, many*) | La nourriture, les courses et l'argent | Au café, Les courses |
| 4 · A2 | Le passé (prétérit) | Les vêtements, la météo et les saisons | Le week-end dernier, Météo et vêtements |
| 5 · A2 | Le futur | Les voyages, les pays et nationalités | Des projets, En voyage |
| 6 · A2 | Comparer | Le sport, les animaux | Le sport, Les animaux |
| 7 · A2 | Pouvoir et devoir (modaux) | Le corps et la santé, la ville | En ville, La santé |
| 8 · A2+ | Le present perfect | Les médias, les loisirs | Séries, jeux et musique, Loisirs et sorties |
| 9 · A2+ | Si… et *would* | Les émotions, les métiers | Les émotions, Plus tard |
| 10 · B1 | Le passif | La nature, les fêtes et traditions | Fêtes et invitations, La planète |

- **Séance du jour** : les nouveautés viennent du niveau en cours (`rankFor` dans `js/levels.js`) : d'abord l'essentiel du niveau, puis l'essentiel des niveaux d'avant pas encore vu (niveau sauté, contenu ajouté depuis), puis les mots « pour aller plus loin ». Jamais de nouveauté d'un niveau pas encore atteint. Les révisions portent sur tout ce qui a été vu.
- **L'essentiel d'un niveau** : ses verbes, les 30 phrases de son chapitre de grammaire, ses 20 échanges de conversation et les mots de niveau 1 de ses thèmes.
- **Défi du niveau** : 15 questions sur l'essentiel du niveau (4 échanges, 4 phrases, 4 mots et 3 verbes ; 5 verbes et 10 mots pour un niveau qui n'aurait pas de grammaire), 12 bonnes réponses pour passer au niveau suivant, +100 points. Nala le propose en bouton principal quand tout l'essentiel du niveau a été vu et que 80 % est su (bonne réponse à la dernière question). Il reste possible avant, par le lien « Déjà facile ? Tente le défi du niveau » : un bon élève saute les niveaux qu'il connaît déjà, sans test de départ. Raté : aucune pénalité, on retente quand on veut.
- **Accueil** : la carte du niveau (numéro, A1 / A2 / B1, nom, barre de ce qui est su, série, points, maîtrisés), puis le bouton principal, toujours visible sans faire défiler, même sur un petit iPhone.
- **Progrès** : le parcours des 10 niveaux (réussi, en cours avec son pourcentage, à venir).
- **Sauvegarde** : `level` (1 à 10) et `finished` (vrai après le défi du niveau 10).

**Étapes suivantes, dans l'ordre :**

1. **Grammaire et phrases** : fait, les 10 chapitres (voir Version 3).
2. **Parler** : fait, l'exercice « Dis-le en anglais » (voir Version 4).
3. **Les 7 nouveaux thèmes** : fait, 314 mots (la journée type, les courses et l'argent, la météo et les saisons, les pays et nationalités, les animaux, les loisirs, les fêtes et traditions). Ils sont à la fin de `data/vocab.json`, pour ne pas changer le numéro des 13 premiers thèmes.

### Versions suivantes

| Version | Module | Contenu |
|---|---|---|
| v2 | Vocabulaire | Fait (décembre 2026) : 20 thèmes, 869 mots en exercices, mélangés aux verbes dans la séance du jour, en répétition espacée |
| v3 | Grammaire et phrases | Fait (décembre 2026) : un chapitre de 30 phrases par niveau, 300 phrases en exercices (voir Version 3) |
| v4 | Oral | Fait (décembre 2026) : « Dis-le en anglais » dans la séance du jour, au micro si un parent l'active, sinon l'élève se note lui-même (voir Version 4). Répondre à Nala : fait avec la conversation (janvier 2027) |
| v5 | Récompenses | Fait (décembre 2026) : 12 accessoires pour Nala débloqués par les points, 12 badges (voir Version 5) |
| v6 | Espace parent | Résumé de la semaine, protégé par un code simple, sans envoi de données |

## Avatar

L'avatar s'appelle Nala : c'est la chienne de la famille, dessinée en version cartoon en SVG par Claude Code, animé en CSS, qui parle avec la voix anglaise intégrée au téléphone. Il ne coûte rien et ne dépend d'aucun service extérieur.

**Personnage : Nala.** Une chienne de type bully, trapue et musclée, au regard doux et attentif. Elle se présente à l'élève par « Hi, I'm Nala! ».

| Trait | À reproduire |
|---|---|
| Robe | Fauve bringé, avec des nuances grises |
| Taches blanches | Plastron blanc sur le poitrail, liseré blanc entre les yeux jusqu'au museau, bouts des pattes blancs |
| Oreilles | Grandes, dressées et pointues, intérieur rose, pointes légèrement tombantes. C'est son trait le plus reconnaissable : à exagérer un peu |
| Tête | Large, museau court et carré, petites rides sur le front |
| Truffe | Gris bleuté |
| Yeux | Bruns ambrés, ronds, expressifs |
| Collier | Rose et fuchsia motif camouflage, boucle argentée. Il sert de couleur d'accent de l'appli |

**Style :** cartoon simple et mignon, grosse tête, petit corps, contours nets. Il doit être reconnaissable par la famille sans être une copie de la photo. On peut l'animer facilement : les oreilles qui bougent quand elle est contente, la tête penchée quand elle écoute.

**Style retenu (décembre 2026) :** le style A, cartoon à contour épais. Le dessin est dans `js/nala-svg.js`, les états et la voix dans `js/avatar.js`.

**Photo de référence :** placer une photo de face dans `reference/nala.jpg`. Claude Code peut lire l'image pour s'en inspirer. Comme le dépôt est public, ajouter le dossier `reference/` au fichier `.gitignore` pour que la photo ne soit pas mise en ligne.

**Règles de dessin :**

- Formes simples et lisibles, couleurs franches, visible en grand sur l'accueil et en petit pendant le quiz.
- Tête, yeux, sourcils et bouche sont des éléments SVG séparés, avec des `id`, pour pouvoir les animer.
- Bouche dessinée en 3 formes au moins : fermée, mi-ouverte, ouverte.

**États et animations :**

| État | Quand | Animation |
|---|---|---|
| Repos | Par défaut | Respiration légère, clignement des yeux toutes les 3 à 6 s |
| Parle | Pendant la voix | La bouche alterne ses formes tant que la voix parle |
| Content | Bonne réponse | Sourire, petit saut |
| Encourage | Mauvaise réponse | Sourcils inclinés, hochement de tête, jamais moqueur |
| Fête | Séance terminée, palier atteint | Bras levés ou confettis |
| Caresse | L'élève touche Nala | Oreilles qui frétillent, yeux plissés, petits cœurs, petite phrase drôle en anglais (*Woof!*, *That tickles!*). Muette pendant une question, pour garder la consigne dans la bulle. Au bout de 8 caresses : *Okay, okay! Let's learn some English now!* Pas de points |

Toutes les animations se coupent si le téléphone est réglé en « réduire les animations » (`prefers-reduced-motion`).

**Voix :**

- Utiliser `speechSynthesis` avec une voix `en-GB` par défaut, `en-US` en option. Si aucune voix anglaise n'est trouvée, afficher le texte sans voix.
- Animer la bouche entre les événements `start` et `end` de la voix. Ne pas compter sur l'événement `boundary`, peu fiable sur iPhone. La liste des voix se charge en différé : attendre l'événement `voiceschanged` avant de choisir la voix.
- Tout ce que dit l'avatar s'affiche aussi dans une bulle de texte, pour les élèves qui ont le son coupé.
- Phrases courtes et variées pour les réactions, tirées au hasard dans des listes : *Well done!*, *Great job!*, *Almost!*, *Don't worry, you'll get it next time.* Pas de « try again » : après une erreur, on passe au verbe suivant.

## Contenu pédagogique

Le contenu suit ce qu'on travaille en 4e-3e (cycle 4), pour viser le niveau A2 en fin de 3e. Il est stocké dans des fichiers JSON séparés du code, pour pouvoir l'enrichir sans toucher au reste.

**Verbes irréguliers (v1) :** la liste de référence est en annexe. Chaque verbe porte un niveau : `1` pour les incontournables, `2` pour le reste du collège. La séance commence par le niveau 1.

Format attendu dans `data/verbs.json` :

```json
{ "base": "go", "preterit": ["went"], "participle": ["gone"], "fr": "aller", "level": 1 }
```

**Grammaire (v3), un chapitre par niveau, dans l'ordre des niveaux (présent, questions, quantifieurs, prétérit, futur, comparatifs, modaux, present perfect, conditionnel, passif) :**

1. Présent simple et présent en *be + -ing*
2. Prétérit simple et prétérit en *be + -ing*
3. Present perfect, et le choix prétérit ou present perfect (*for*, *since*, *already*, *yet*, *ever*, *never*)
4. Futur : *will* et *be going to*
5. Modaux : *can*, *could*, *must*, *mustn't*, *should*, *have to*, *don't have to*
6. Comparatifs et superlatifs
7. Conditionnel avec *if* + prétérit, puis *would*
8. Voix passive (3e)
9. Formation des questions et mots interrogatifs
10. Quantifieurs : *some*, *any*, *much*, *many*, *a lot of*, *a few*, *a little*

Chaque chapitre contient un rappel de la règle en 3 lignes maximum, en français, puis 30 exercices courts (trou à compléter, choix multiple, remise en ordre de mots), pour que le jeu ne tourne pas en rond. Format et règles d'écriture : voir Version 3.

**Vocabulaire (v2) :** 30 à 50 mots par thème, chacun avec traduction et phrase d'exemple courte en anglais. Format dans `data/vocab.json`, un thème par bloc :

```json
{ "themes": [ { "id": "maison", "name": "La maison", "words": [
  { "en": "flat", "fr": "l'appartement", "example": "We live in a flat in the city centre.", "level": 1, "alt": ["apartment"] }
] } ] }
```

`alt` (facultatif) : autres réponses acceptées quand l'élève écrit, par exemple la forme américaine. `note` (facultatif) : une remarque courte en français, par exemple un faux ami. Anglais britannique comme au collège. L'exemple contient le mot et fait 12 mots au plus (vérifié dans `tests.html`). Thèmes : la maison, l'école, la famille, le sport, le corps et la santé, la nourriture, les vêtements, les métiers, les voyages et transports, la ville, la nature et l'environnement, les émotions et le caractère, les médias et la technologie, puis (décembre 2026) la journée type, les courses et l'argent, la météo et les saisons, les pays et nationalités, les animaux, les loisirs, les fêtes et traditions. Un mot anglais n'apparaît qu'une fois dans tout le fichier : *rain*, *snow* ou *cat* sont dans « La nature », la météo et les animaux ne les répètent pas.

**Générateur :** comme pour la grammaire, les mots sont écrits dans un script Python du bloc-notes de session, qui refait avant d'écrire le JSON les vérifications de `tests.html` (doublons, traductions en double, exemples) et passe le correcteur `pyspellchecker`. `data/vocab.json` fait foi : une petite correction peut s'y faire directement. Un nouveau thème s'ajoute à la fin du fichier et dans `levels.json`.

**Qualité :** une erreur dans une liste de mots s'apprend aussi bien qu'une bonne réponse. Depuis décembre 2026, à la demande du propriétaire, c'est Claude Code qui relit le contenu qu'il génère avant mise en ligne : orthographe (correcteur anglais et français), sens et niveau de chaque mot, exemples, doublons, plus les tests de `tests.html`. Il signale les doutes au propriétaire au lieu de trancher seul.

## Données et vie privée

L'application ne collecte aucune donnée : l'utilisateur est mineur, et il n'y a aucune raison de faire sortir quoi que ce soit de son téléphone.

- Pas de compte, pas de nom, pas d'adresse e-mail, pas d'âge demandé. Un prénom ou pseudo facultatif, stocké uniquement sur l'appareil, pour que l'avatar salue l'élève.
- Aucun outil de statistiques, aucun cookie publicitaire, aucune police ni script chargé depuis un service tiers qui pourrait suivre l'utilisateur. On utilise les polices système du téléphone : rien à télécharger ni à inclure.
- La progression est stockée dans `localStorage`, sous une seule clé versionnée (`nalafluent.v1`), pour pouvoir faire évoluer le format sans perdre les données existantes.
- La reconnaissance vocale (v4) passe par le moteur du navigateur. Sur certains navigateurs, la voix est traitée par les serveurs d'Apple ou de Google : l'app l'indique en une phrase avant d'activer le micro (Réglages, panneau Parler, puis une confirmation), et le micro reste désactivé par défaut. L'appli ne garde ni la voix ni le texte entendu. La page « À propos » le dit aussi.
- Une page « À propos » courte indique ces points en français simple.

## Design et ergonomie

L'app doit donner envie à un ado de 14 ans de l'ouvrir : un look de jeu mobile soigné, pas de fiche scolaire.

- **Mobile d'abord** : conçu pour un écran de 375 px de large, utilisable d'une main, sans défilement horizontal. Doit aussi rester correct sur tablette et ordinateur.
- **Zones tactiles** d'au moins 44 px, champs de saisie en 16 px minimum (sinon l'iPhone zoome tout seul).
- **Clavier** : sur les champs de réponse, désactiver la correction automatique et la majuscule automatique (`autocomplete="off"`, `autocorrect="off"`, `autocapitalize="off"`, `spellcheck="false"`), sinon le téléphone « corrige » les réponses.
- **Encoches et barre du bas de l'iPhone** : marges avec `env(safe-area-inset-*)`.
- **Thème clair et thème sombre**, qui suivent le réglage du téléphone.
- **Couleurs** : une couleur dominante vive, une couleur d'accent pour les bonnes réponses, une couleur douce (pas de rouge agressif) pour les erreurs. Pour du texte coloré, utiliser `--main-ink`, `--accent-ink`, `--good-ink` et `--bad-ink` (dans `css/style.css`) : leur contraste est vérifié en thème clair et sombre.
- **Retour immédiat** : chaque réponse déclenche une réaction visible en moins de 200 ms, plus une vibration courte si le téléphone le permet (Android seulement : l'iPhone ne vibre pas depuis une page web).
- **Séances courtes** : une séance tient en 5 minutes, avec une barre de progression visible.
- **Ton** : encourageant, jamais culpabilisant. Pas de message du type « Tu as perdu ta série » en rouge.

## Vérifier et mettre en ligne

- **Tests :** ouvrir `tests.html` dans un navigateur (en ligne : `https://fabienjuste6159.github.io/nalafluent/tests.html`). La page affiche « Tout est bon » ou la liste de ce qui est à revoir. On ne met jamais en ligne une version qui ne passe pas. Quand on ajoute une règle importante, on ajoute le test qui va avec.
- **Sur un vrai téléphone :** la liste à cocher est dans `VERIFICATION.md`. La refaire après chaque gros changement.
- **Mise en ligne :** GitHub Pages publie automatiquement la branche `main`. À chaque mise en ligne, changer `VERSION` en haut de `sw.js` (et ajouter tout nouveau fichier à sa liste `FILES`), sinon les téléphones gardent l'ancienne version.

## Plan de développement avec Claude Code

Le projet se construit en 7 étapes, une par session de Claude Code, en testant sur le téléphone à la fin de chacune.

**Avant de commencer :**

- Créer un compte GitHub gratuit et un dépôt public vide (`nalafluent`)
- Exporter ce document en Markdown et le placer à la racine du dépôt sous le nom `CLAUDE.md` : Claude Code le lit automatiquement à chaque session
- Placer une photo de Nala de face dans le dossier reference/ du projet

**Les étapes et les consignes à donner à Claude Code :**

1. **Socle et mise en ligne**

    ```
    Lis CLAUDE.md. Crée la structure de dossiers décrite, un index.html avec un écran d'accueil provisoire, le manifest.json, le service worker et des icônes provisoires. Configure le déploiement sur GitHub Pages. Je dois pouvoir ouvrir le lien sur mon iPhone et l'ajouter à l'écran d'accueil.
    ```

2. **Avatar**

    ```
    Dessine Nala en SVG d'après la section Avatar de CLAUDE.md et la photo reference/nala.jpg. Propose 3 variantes de style sur une page de comparaison. Une fois que j'ai choisi, intègre-le avec tous ses états et animations dans js/avatar.js.
    ```

3. **Voix**

    ```
    Crée js/speech.js : synthèse vocale en-GB / en-US, animation de la bouche de l'avatar pendant qu'il parle, bulle de texte, et repli propre s'il n'y a pas de voix anglaise. Ajoute un bouton de test sur l'accueil.
    ```

4. **Données des verbes**

    ```
    Crée data/verbs.json à partir de l'annexe de CLAUDE.md, au format indiqué dans la section Contenu. N'ajoute aucun verbe qui n'est pas dans l'annexe. Liste-moi ensuite les verbes à double forme pour que je vérifie.
    ```

5. **Quiz et répétition espacée**

    ```
    Crée js/srs.js (boîtes de Leitner) et js/modules/verbs.js : séance du jour de 10 questions avec les 3 types de questions décrits, correction immédiate et réactions de l'avatar.
    ```

6. **Défis, progression et réglages**

    ```
    Crée data/challenges.json et l'écran Défis (défi du jour, défi de la semaine, page Idées) d'après CLAUDE.md. Crée aussi js/storage.js et les écrans Progression et Réglages : série de jours, points, verbes maîtrisés, export / import par code à copier, choix de la voix et de sa vitesse, invitation à installer l'app sur l'écran d'accueil.
    ```

7. **Vérification finale**

    ```
    Relis tout le projet par rapport à CLAUDE.md, section Critères de validation. Corrige ce qui ne passe pas et donne-moi la liste de ce que je dois tester moi-même sur l'iPhone.
    ```

Pour chaque module suivant (vocabulaire, grammaire, oral…), même principe : une session par module, en demandant d'abord à Claude Code de générer le contenu JSON pour relecture, puis l'écran.

## Critères de validation

La v1 est terminée quand tous ces points passent sur un vrai iPhone (Safari et app installée) et sur un téléphone Android (Chrome).

- Le lien s'ouvre sans compte ni connexion
- L'app s'ajoute à l'écran d'accueil avec la bonne icône et s'ouvre en plein écran
- En mode avion, l'app installée s'ouvre et le quiz fonctionne
- L'avatar parle en anglais après le bouton « Commencer », sa bouche bouge pendant la voix et s'arrête après
- Son coupé : le texte de l'avatar reste lisible dans la bulle
- Une séance de 10 questions se termine en 5 minutes environ
- Le clavier ne met pas de majuscule et ne corrige pas les réponses
- *learnt* et *learned* sont acceptés tous les deux, *goed* est refusé
- Un verbe raté revient dans la séance suivante
- Après fermeture et réouverture, la progression est conservée
- Un code exporté puis importé sur un autre appareil restaure la progression
- Aucune requête réseau vers un autre domaine que celui de l'app (vérifiable dans les outils de développement de Chrome)
- Pas de défilement horizontal à 375 px de large, lisible en thème clair et sombre
- Animations coupées quand « réduire les animations » est activé

- Un défi validé donne ses points, « Autre défi » en propose un différent
- Les liens de l'écran Idées s'ouvrent hors de l'appli
- Depuis l'ouverture, l'élève est dans un exercice en 2 appuis maximum

**v2 (vocabulaire) :**

- La séance du jour mélange verbes et mots. Aucune liste à lire, ni de mots ni de verbes : que du jeu
- Un mot nouveau est d'abord posé en « Que veut dire… ? », jamais en saisie
- *The kitchen* est accepté pour *kitchen*, *short* est refusé pour « le short »
- Un mot raté revient dans la séance suivante

**v3 (grammaire et phrases) :**

- Une phrase nouvelle est d'abord posée en phrase à trou, avec sa ligne de rappel
- *does not* est accepté pour *doesn't*, *Why do not you* est refusé
- Les étiquettes se placent et se retirent d'un appui, l'étiquette piège n'est jamais une bonne réponse
- *Every day my sister plays the piano* est accepté comme *My sister plays the piano every day*

**v4 (parler) :**

- Micro coupé par défaut : « Dis-le en anglais » se fait à voix haute, puis l'élève écoute Nala et se note
- Le micro ne s'active qu'après la phrase d'explication et une confirmation
- Avec le micro, la phrase bien dite est reconnue, *My sister play the piano* est refusé
- « Je ne peux pas parler maintenant » remplace la question et coupe l'oral jusqu'au lendemain
- Jamais de question à voix haute dans le défi du niveau

**v5 (récompenses) :**

- Après la première séance, le nœud rose est débloqué et se met d'un appui depuis la fin de séance
- Un accessoire verrouillé ne se met pas, Nala dit combien de points il manque
- La tenue de Nala est conservée après fermeture de l'appli et après un code de sauvegarde
- Un badge gagné ne se perd pas, même quand la série s'arrête

**Pratique et immersion (étape 1) :**

- Un mot déjà vu revient surtout dans sa phrase : à compléter, à reconstruire, à répéter
- « Répète après Nala » ne montre la phrase qu'après, et jamais dans le défi du niveau
- Nala dit *new glasses*, jamais *a new glasses*

**Conversation (étape 2) :**

- La séance du jour a 3 échanges, 3 phrases, 3 mots et 1 verbe, dans un ordre aléatoire
- Un échange nouveau est d'abord posé en « Réponds à Nala », avec la remarque dans la correction
- Au micro, *I'm fine, thanks. And you?* est accepté, *I go well, thanks* et *I have 14 years* sont refusés
- « Je ne peux pas parler maintenant » donne le même échange en étiquettes, qui ne compte pas pour le badge « À voix haute »
- Progrès montre une jauge par partie : Conversation, Grammaire, Vocabulaire, Conjugaison

**Niveaux :**

- La séance du jour ne propose jamais de nouveauté d'un niveau pas encore atteint
- Le défi du niveau donne le niveau suivant avec 12 bonnes réponses sur 15, sans pénalité en cas d'échec
- Un bon élève peut sauter un niveau en réussissant son défi tout de suite
- Le bouton principal de l'accueil reste visible sans faire défiler, même sur un petit iPhone

## Annexe : verbes irréguliers

La liste de référence compte 91 verbes : 52 de niveau 1 (incontournables) et 39 de niveau 2. Une barre oblique sépare deux formes acceptées toutes les deux.

Pour la voix : *read* se prononce différemment au présent (« ride ») et au prétérit et participe (« red »). La synthèse vocale peut se tromper, donc l'exercice d'écoute doit exclure *read*.

| Base | Prétérit | Participe passé | Traduction | Niveau |
|---|---|---|---|---|
| be | was / were | been | être | 1 |
| beat | beat | beaten | battre | 2 |
| become | became | become | devenir | 1 |
| begin | began | begun | commencer | 1 |
| bite | bit | bitten | mordre | 2 |
| blow | blew | blown | souffler | 2 |
| break | broke | broken | casser | 1 |
| bring | brought | brought | apporter | 1 |
| build | built | built | construire | 2 |
| burn | burnt / burned | burnt / burned | brûler | 2 |
| buy | bought | bought | acheter | 1 |
| catch | caught | caught | attraper | 2 |
| choose | chose | chosen | choisir | 1 |
| come | came | come | venir | 1 |
| cost | cost | cost | coûter | 2 |
| cut | cut | cut | couper | 2 |
| do | did | done | faire | 1 |
| draw | drew | drawn | dessiner | 2 |
| dream | dreamt / dreamed | dreamt / dreamed | rêver | 2 |
| drink | drank | drunk | boire | 1 |
| drive | drove | driven | conduire | 1 |
| eat | ate | eaten | manger | 1 |
| fall | fell | fallen | tomber | 1 |
| feed | fed | fed | nourrir | 2 |
| feel | felt | felt | ressentir, se sentir | 1 |
| fight | fought | fought | se battre | 2 |
| find | found | found | trouver | 1 |
| fly | flew | flown | voler (dans les airs) | 1 |
| forget | forgot | forgotten | oublier | 1 |
| forgive | forgave | forgiven | pardonner | 2 |
| freeze | froze | frozen | geler | 2 |
| get | got | got / gotten | obtenir, devenir | 1 |
| give | gave | given | donner | 1 |
| go | went | gone | aller | 1 |
| grow | grew | grown | grandir, pousser | 2 |
| hang | hung | hung | accrocher | 2 |
| have | had | had | avoir | 1 |
| hear | heard | heard | entendre | 1 |
| hide | hid | hidden | cacher | 2 |
| hit | hit | hit | frapper | 2 |
| hold | held | held | tenir | 2 |
| hurt | hurt | hurt | blesser, faire mal | 2 |
| keep | kept | kept | garder | 1 |
| know | knew | known | savoir, connaître | 1 |
| lead | led | led | mener | 2 |
| learn | learnt / learned | learnt / learned | apprendre | 1 |
| leave | left | left | partir, quitter | 1 |
| lend | lent | lent | prêter | 2 |
| let | let | let | laisser | 2 |
| light | lit | lit | allumer | 2 |
| lose | lost | lost | perdre | 1 |
| make | made | made | fabriquer, faire | 1 |
| mean | meant | meant | signifier, vouloir dire | 2 |
| meet | met | met | rencontrer | 1 |
| pay | paid | paid | payer | 1 |
| put | put | put | mettre, poser | 1 |
| read | read | read | lire | 1 |
| ride | rode | ridden | faire du vélo, du cheval | 2 |
| ring | rang | rung | sonner | 2 |
| run | ran | run | courir | 1 |
| say | said | said | dire | 1 |
| see | saw | seen | voir | 1 |
| sell | sold | sold | vendre | 1 |
| send | sent | sent | envoyer | 1 |
| shine | shone | shone | briller | 2 |
| shoot | shot | shot | tirer | 2 |
| show | showed | shown | montrer | 2 |
| shut | shut | shut | fermer | 2 |
| sing | sang | sung | chanter | 1 |
| sink | sank | sunk | couler | 2 |
| sit | sat | sat | s'asseoir | 1 |
| sleep | slept | slept | dormir | 1 |
| smell | smelt / smelled | smelt / smelled | sentir (une odeur) | 2 |
| speak | spoke | spoken | parler | 1 |
| spell | spelt / spelled | spelt / spelled | épeler | 2 |
| spend | spent | spent | dépenser, passer (du temps) | 2 |
| stand | stood | stood | être debout | 1 |
| steal | stole | stolen | voler (dérober) | 2 |
| stick | stuck | stuck | coller | 2 |
| swim | swam | swum | nager | 1 |
| take | took | taken | prendre | 1 |
| teach | taught | taught | enseigner | 1 |
| tear | tore | torn | déchirer | 2 |
| tell | told | told | raconter, dire | 1 |
| think | thought | thought | penser | 1 |
| throw | threw | thrown | lancer, jeter | 2 |
| understand | understood | understood | comprendre | 1 |
| wake | woke | woken | se réveiller | 1 |
| wear | wore | worn | porter (un vêtement) | 1 |
| win | won | won | gagner | 1 |
| write | wrote | written | écrire | 1 |

