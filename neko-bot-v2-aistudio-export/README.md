# Neko-Bot v2 — Export Autonome pour Google AI Studio (Mode Build)

Ce dossier contient **100 % du moteur 3D, du design, des 2 skins morphables, des 22 expressions LED, des 18 tricks, de la locomotion féline et du mini-jeu** de **Neko-Bot v2**, totalement isolé du reste de **K-STAGE Studio** (aucune dépendance externe autre que `three`).

Tu peux importer ce dossier directement dans **Google AI Studio (mode Build)** pour peaufiner les proportions, les matériaux ou les animations, puis **ré-importer les 4 fichiers de `src/companion/` par simple copier-coller** dans `h:\Antigravity_work\kstage-editor\src\companion\`.

---

## 1. Structure des fichiers (rangés par rôle)

```text
neko-bot-v2-aistudio-export/
├── README.md                          ← Ce guide d'architecture et d'intégration
├── package.json                       ← Dépendances minimales (react, three, vite)
├── index.html                         ← Page hôte du workbench
└── src/
    ├── main.tsx                       ← Point d'entrée React du workbench
    ├── App.tsx                        ← Panneau de test interactif (poses, 18 tricks, 22 expressions, skins, FFT, mini-jeu, caméra 360°)
    └── companion/                     ← LES 4 FICHIERS EXACTS DE K-STAGE STUDIO
        ├── NekoV2Backbone.ts          ← Squelette articulé, géométrie 3D, IK 2-os, queue spline, 2 skins, 18 tricks, locomotion & états
        ├── NekoFaceCanvas.ts          ← Rendu 2D->3D des 22 expressions LED optiques (yeux G/D séparés, clignements, saccades)
        ├── NekoBotScene.ts            ← Scène Three.js, éclairage Softbox PMREM, caméra 3×2, boucle FPS adaptative, télémétrie
        └── NekoMiniGame.ts            ← Mini-jeu 3D à la demande "Attrape-Étoiles" (0 allocation tant que fermé)
```

---

## 2. Comment Neko-Bot v2 est géré dans K-STAGE Studio

Dans le vrai dépôt `kstage-editor/`, la couche 3D est **strictement séparée** de l'intelligence artificielle (`brain.ts`, `context.ts`, `knowledge.ts`, `geminiLiveClient.ts`) et de l'audio :

1. **`NekoCompanion.tsx` (conteneur React du dock)** :
   - Monte `new NekoBotScene(canvas, 320, onContextLost, liveAudioGetter, true, 210)` dans un canvas transparent `320×210` (zone de jeu invisible ~3×2 sans bordure ni focus ring).
   - Passe en lecture seule l'état visuel du bot via `scene.setBotVisualState('idle' | 'listening' | 'speaking' | 'thinking' | 'success' | 'warning', speakingEnergy)`.
   - Passe le skin actif via `scene.setSkin('local' | 'api', true)` (morphing fluide en direct).
   - Lit passivement l'audio via `liveAudioGetter()` (`LiveAudioFrame`: `{ playing, bpm, beatPhase, overall, bass, mid, high }`) pour la danse FFT.
   - Ouvre le mini-jeu uniquement au clic sur le bouton `🎮` (`scene.startMiniGame(onChange)`), agrandit le canvas à `360×268` (`cameraDist` est compensé automatiquement par la hauteur pour éviter tout saut d'échelle), et le ferme sur `Échap` (`scene.stopMiniGame()` + `blur()`).
   - Met la scène en pause (`scene.setPaused(true)` → **0 FPS**) quand le compagnon est replié, quand l'onglet est caché, ou pendant le Playtest plein écran `F5`.
   - Affiche un fallback SVG (`SvgFallbackCat`) si `webglcontextlost` survient.

2. **`OnboardingTour.tsx` (tutoriel interactif)** :
   - Crée une instance secondaire `new NekoBotScene(canvas, 220, ..., isPrimary = false, 220)` pour ne pas écraser `window.__NEKO_PERF__` ni `window.__NEKO_DEMO__`.

---

## 3. Points clés de l'architecture 3D (`NekoV2Backbone.ts`)

- **Proportions « Cute + Élégant »** :
  - `HEAD_SCALE = 0.72` (ratio tête/corps chaton stylisé), `spine` en `LatheGeometry` continu (`y = 0.138`, `chest.y = 0.162`, zéro taille de guêpe pincée), `ARM = { L1: 0.228, L2: 0.222, H: 0.054 }`, `LEG = { L1: 0.218, L2: 0.210, H: 0.052 }`, `pelvisY = 0.398`.
- **Squelette & Cinématique 3 couches** :
  - **Couche 1 (Base)** : postures (`stand`, `prowl`, `loaf`, `sit`, `wave`, `cheeks`, `hearts`, `nap`, `dance`, `run`) + boucle autonome *Living Cat* (`walk`, `sniff`, `groom`, `stalk_pounce`, `explore`, `loaf_rest`, `stretch`) avec foulée 4-temps zéro-patinage (`S = 0.185`, `dPhase/dt = 1.68 * speed`).
  - **Couche 2 (Actions)** : danse FFT (`2A`), états bot visuels (`2B`), mini-jeu (`2C`), 18 tricks (`2D`).
  - **Couche 3 (Additif permanent)** : ressorts 2ᵉ ordre (`rigSpringX/Y/Z/Yaw/Pitch/Roll`), cascade d'inertie `pelvis → spine → chest → neck → head`, suivi du regard, oreilles réactives à la vélocité, queue spline `CatmullRomCurve3` avec transport parallèle sans singularité (`fillTubeFromCurve`) et lissage `tailCtrlSmooth`.

---

## 4. Règles à respecter dans AI Studio Build pour un ré-import 100 % compatible

Si tu modifies les fichiers dans AI Studio Build, demande-lui de respecter ces 4 invariants :
1. **Conserver les signatures publiques** de `NekoBotScene`, `NekoV2Backbone`, `NekoFaceCanvas` et `NekoMiniGame` (et les types exportés `NekoPose`, `NekoTrick`, `NekoExpression`, `NekoSkin`, `NekoBotVisualState`, `LiveAudioFrame`, `NekoMiniGameState`).
2. **Zéro nouvelle dépendance npm** dans `src/companion/` (uniquement `three`).
3. **Budget performance Studio** : garder `avgRenderMs < 1.5 ms`, `0` shadow maps, `0` post-processing (`UnrealBloomPass` interdit), et `0` allocation dans `update()`.
4. **Pour ré-importer dans K-STAGE Studio** : remplace uniquement les fichiers modifiés dans `h:\Antigravity_work\kstage-editor\src\companion\`, puis lance `npm run build` dans `kstage-editor/`.
