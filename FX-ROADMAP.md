# Graphics, sound and effects: 1,000 improvements

Asked for 2026-12-25: "How would you improve the graphics, sounds and effects with 1000 improvements using online free
assets or creating your own". This is a plan; only ticked items are built. Numbers 3001 to 4000 clash with no earlier list.

It was written against version 1.112.0 (`GRAPHICS.md`). Versions 1.113.0 to 1.123.0 (`PROGRAM-LOG.md`) added more since, such as a card
inspector and new music: check each item against the game first, and tick what is already there. `POLISH-ROADMAP.md` (1001 to 2006) already lists one sound and one effect
for each game action and keyword. This list covers what that one doesn't: 3D objects, materials, places, creatures, instruments
and craft. Where the two meet (its sections B, C, D, E and N), build them together and tick both.

**C** = made in code (834). **A** = a free asset (26). **M** = both, or either one (140).

## Rules for every session

- `CLAUDE.md` first: free only, nothing copied from other card games, no sign-ups or trackers, games and replays unchanged.
- Presentation only. Effects go through `stage3.js` and `director3.js`, never the engine, and never make the game wait.
- Every item respects Fewer animations, reduced flashes, the sound switch and the quality levels.
- Ask the owner before each download. Read the licence on the author's own page that day and record it (3001).
- Build 10 to 25 items at a time from one section. Test with `tests/three.mjs`, `tests/stage.mjs`, uitest and `tests/bench3d.mjs`,
  look at screenshots, and tick with a "Done:" note. An item that turns out worse when seen or heard is dropped, with the reason.
- Items can depend on each other: models need the glTF reader (3010) and the ten-model test in section F first.

## Free sources

| Source | For | Licence, as read on 2026-12-25 | Use |
|---|---|---|---|
| [ambientCG](https://docs.ambientcg.com/license/) | Surfaces | CC0; raw files may be shipped | Yes (already used) |
| [Poly Haven](https://polyhaven.com/license) | Skies, surfaces, props | CC0; no scraping of the site | Yes |
| [Kenney](https://kenney.nl/support) | Card, dice, impact and button sounds; particle pictures | CC0 (read in search results; their page refused the reader) | Yes, after opening the page |
| [KayKit](https://kaylousberg.itch.io/kaykit-dungeon-remastered) | Dungeon props, adventurer figures | CC0 for the dungeon pack; check each other pack | Yes, per pack |
| [Quaternius](https://quaternius.com/faq.html) | Animated figures and shared movements | Differs by pack: CC0, or its own licence that bars direct resale | Only packs marked CC0 |
| [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) | Orchestra samples | CC0; the page notes samples from other sources | Yes, after checking each file |
| [OpenGameArt](https://opengameart.org/content/faq) | Sounds, pictures, models | Differs by item | CC0, CC BY and OGA-BY only, with credit |
| [Freesound](https://freesound.org/help/faq/) | Animal voices, weather | Differs by sound; needs an account | CC0 only, downloaded by the owner |
| [Sonniss](https://sonniss.com/gdc-bundle-license/) | Sound effects | Raw files may not be passed on | No: this game ships raw files |
| [Pixabay](https://pixabay.com/service/license-summary/) | Sounds, music | No passing on unchanged files | No, for the same reason |

**Card pictures.** Scryfall asks apps not to distort, skew or stretch card images and not to cover the artist's name or copyright line
(read from [a copy of its rules](https://cran.csiro.au/web/packages/scryr/vignettes/imagery.html); [the page itself](https://scryfall.com/docs/api/images) refused the reader). Section E, and the
card-art parts of section H, are on hold until the owner has read that page. What may be built without waiting: light, shadow and particles
over or around a picture that itself stays as it is.

## Sections

| Section | Area | Phase | Items | Numbers |
|---|---|---|---:|---|
| A | Asset pipeline and licences | 1 | 30 | 3001–3030 |
| B | Light and rendering | 1 | 44 | 3031–3074 |
| C | Materials and surfaces | 1 | 34 | 3075–3108 |
| D | Cards as physical objects | 1 | 45 | 3109–3153 |
| E | Living art and depth | 2 | 35 | 3154–3188 |
| F | Creatures in 3D, by kind | 3 | 75 | 3189–3263 |
| G | Animation craft | 1 | 35 | 3264–3298 |
| H | Spell effects | 2 | 130 | 3299–3428 |
| I | Lands and mana | 2 | 45 | 3429–3473 |
| J | Artifacts, enchantments, planeswalkers and tokens | 2 | 50 | 3474–3523 |
| K | Combat choreography | 2 | 40 | 3524–3563 |
| L | Battlefields and weather | 2 | 75 | 3564–3638 |
| M | Camera and direction | 2 | 34 | 3639–3672 |
| N | Interface in 3D | 2 | 49 | 3673–3721 |
| O | Creature voices | 2 | 55 | 3722–3776 |
| P | Spell, card and object sounds | 1 | 45 | 3777–3821 |
| Q | Ambience | 3 | 34 | 3822–3855 |
| R | Mixing and space | 1 | 25 | 3856–3880 |
| S | Music with real instruments | 3 | 25 | 3881–3905 |
| T | Big moments | 3 | 30 | 3906–3935 |
| U | Performance, comfort, tools and tests | 1 | 65 | 3936–4000 |

Phase 1 (323 items): foundations, speed, comfort and sound quality. Phase 2 (513): cards in play, spells, combat, places and
interface. Phase 3 (164): figures, music, ambience and big moments.

## Where to start

1. **Card pictures:** done in 1.123.1 (item 3154).
2. **Measure and protect:** Auto on integrated graphics, the flash limit, no stutter on the first spell (section U).
3. **Listen:** the owner's listening sheet for the 65 sounds there are, then recorded card, dice and impact layers (R, then P).
4. **Light:** image-based light, contact shadows, better tone mapping (B). Everything on the table looks better at once.
5. **Card feel:** shuffles, landing and settling, piles that match their size (D, G).
6. **Figures, as a test:** ten small models on the table, judged by eye before the rest of section F is built.

## A. Asset pipeline and licences (items 3001–3030, phase 1)

- [x] 3001. (A) Asset register: one JSON file lists every outside file with its source page, author, licence, date and checksum.
  Done: `public/assets/register.json`, with the fonts, icons and textures already in the game too.
- [x] 3002. (C) Licence test: CI fails when a file in public/assets is missing from the register.
  Done: `tests/assets.mjs`, in CI.
- [x] 3003. (C) Credits window in Help, built from the register, so credits can't fall behind.
  Done: Help → Credits and licences.
- [x] 3004. (A) Keep each pack's own licence text beside its files.
  Done: 1.126.0. `LICENSE-casino-audio.txt` beside the recordings; `tests/assets.mjs` fails without it. ambientCG's licence is on its site and in the register.
- [x] 3005. (C) Allow only CC0, CC BY, OGA-BY and OFL; the test refuses NC, ND, SA and "unknown".
  Done: `ALLOWED` in `tools/assets.mjs`; the test refuses the rest.
- [ ] 3006. (A) Check the Quaternius Ultimate Monsters licence at the author's own site, because the Sketchfab copy says both CC0 and CC BY.
- [ ] 3007. (A) Ask the owner before each download, with the file's name, source and size.
- [ ] 3008. (C) Tool that resizes and compresses pictures to WebP at 512, 1K and 2K.
- [x] 3009. (C) Tool that packs roughness, height and shade maps into one picture's channels.
  Done: `tools/assets.mjs surface`: normal and roughness share one picture, the shade goes into the color.
- [ ] 3010. (C) glTF reader of our own (about 300 lines): meshes, bones, clips and materials.
- [ ] 3011. (C) Tool that strips unused bones, clips and vertex data from models before they ship.
- [ ] 3012. (C) Mesh compaction: 16-bit positions and packed normals, about half the size.
- [ ] 3013. (C) Tool that trims, levels and converts recordings to Ogg Opus with an AAC copy for older browsers.
  Open: not needed for the Kenney files, which ship as they are; the game trims them. A browser that can't read Ogg plays the made sounds.
- [x] 3014. (C) Loudness step in the audio tool so every recording arrives at the same level.
  Done: 1.126.0. The game does it itself as it loads a recording (`recorded3.js`): as loud as the sound it lies over, within 2 dB for all 34 takes.
- [x] 3015. (C) Size budget: assets may add at most 40 MB to the zip; the build prints the total by folder.
  Done: `tests/assets.mjs` prints the weight and fails over 40 MB.
- [x] 3016. (C) Load assets when first needed, never at startup.
  Done: 1.125.0. Surfaces load when first drawn.
- [x] 3017. (C) Every asset has a made-in-code stand-in, so a missing file never leaves a hole.
  Done: 1.125.0. For surfaces: the drawn one stands in, also on Low.
- [ ] 3018. (C) Save loaded assets in the browser's store so they work offline.
- [ ] 3019. (C) "High detail pack" as a separate optional zip, so the main zip stays small.
- [ ] 3020. (C) Checksum check on load; a damaged file falls back to the stand-in.
- [ ] 3021. (C) Gallery page showing every model, texture and sound with its credit.
- [ ] 3022. (C) Color normalizing tool so textures from different sources share one brightness range.
- [ ] 3023. (C) Scale guide: every model is imported at the table's own units.
- [x] 3024. (C) Check that imported textures tile without a visible seam.
  Done: `tools/assets.mjs surface` refuses a picture whose edge step is over 1.8 times the steps inside.
- [ ] 3025. (C) Turntable screenshots of each model for quick review.
- [ ] 3026. (C) Side-by-side page: old look against new look for each asset swap.
- [x] 3027. (A) Texture shortlist from ambientCG and Poly Haven (both CC0), chosen by surface needed and not by looks alone.
  Done: 12 surfaces in `design/assets/shortlist.json`, chosen from their previews. Nothing fits silk (3087) or bone (3086); brushed steel (3080) is already here (Metal009).
- [ ] 3028. (A) Sound shortlist from Kenney and CC0 entries on OpenGameArt; Freesound needs an account, so the owner would download those.
  Open: Kenney's site and OpenGameArt turn automated readers away, so the owner downloads those. Two Kenney packs are on the shortlist; read the licence on their pages first.
- [x] 3029. (C) Leave Sonniss and Pixabay sounds out: their terms limit passing on raw files, and this zip holds raw files.
  Done: the test refuses both.
- [ ] 3030. (C) Style sheet for outside art (palette, contrast, detail size) so nothing looks pasted in.

## B. Light and rendering (items 3031–3074, phase 1)

- [ ] 3031. (C) Image-based light: each battlefield lights cards from its own sky, drawn once into a small cube map.
- [ ] 3032. (A) Try Poly Haven HDRIs as the source for those skies and compare them with the drawn ones.
- [ ] 3033. (C) Contact shadows: a tight dark line where a card touches the table.
- [ ] 3034. (C) Shadow softness that grows with a card's height above the table.
- [ ] 3035. (C) Colored shadows under stained glass, gems and magic light.
- [ ] 3036. (C) Screen-space ambient occlusion, half size, on High and Ultra.
- [ ] 3037. (C) Light from spells falls on nearby cards' faces and edges.
- [ ] 3038. (C) Light from glowing cards spills on the mat beneath them.
- [ ] 3039. (C) Two-layer specular on cards: soft paper under a sharp varnish.
- [ ] 3040. (C) Better tone mapping that keeps bright fire orange instead of white.
- [ ] 3041. (C) Exposure that adapts slowly after a bright flash.
- [ ] 3042. (C) Bloom in five sizes for a small core and a wide halo.
- [ ] 3043. (C) Bloom colored by the light's own color with no gray veil.
- [ ] 3044. (C) Depth fog that thickens toward the far rim of the table.
- [ ] 3045. (C) Light shafts that are cut by tall props.
- [ ] 3046. (C) Volumetric cone under each lantern on Ultra.
- [ ] 3047. (C) Screen-space reflections on polished ground, faded by roughness.
- [ ] 3048. (C) Heat shimmer above lava and fire spells.
- [ ] 3049. (C) Water refraction for the sea battlefield.
- [ ] 3050. (C) Order-independent blending for overlapping smoke and glass.
- [ ] 3051. (C) Soft particles that fade where they meet a card.
- [ ] 3052. (C) Particles lit by the key light, so smoke has a bright and a dark side.
- [ ] 3053. (C) Particles that cast faint shadows on Ultra.
- [ ] 3054. (C) Temporal anti-aliasing with a sharpen step.
- [ ] 3055. (C) FXAA for Low, where multisampling costs too much.
- [ ] 3056. (C) Dithering to remove banding in dark skies.
- [ ] 3057. (C) Slight vignette that follows the active player's board.
- [ ] 3058. (C) Color grading by lookup table, one per battlefield.
- [ ] 3059. (C) Color grading that shifts gently between turns.
- [ ] 3060. (C) Rim light on the card you point at.
- [ ] 3061. (C) Key light that moves a little toward the active player.
- [ ] 3062. (C) Night version of every battlefield's light for the day/night mechanic.
- [ ] 3063. (C) Candle flicker driven by noise with a different seed per flame.
- [ ] 3064. (C) Lightning that lights the whole table for two frames, limited by the flash setting.
- [ ] 3065. (C) Caustics on the ground under water and crystals.
- [ ] 3066. (C) Glints on metal that twinkle as the camera sways.
- [ ] 3067. (C) Decals that follow bumps in the ground.
- [ ] 3068. (C) Wet look: ground turns darker and shinier under rain and water spells.
- [ ] 3069. (C) Snow and ash build-up on card rims and props in long turns.
- [ ] 3070. (C) Clustered lights: from 6 to 32 small lights at the same cost.
- [ ] 3071. (C) Depth of field in close-ups only, never while you choose.
- [ ] 3072. (C) Motion blur along the path for fast thrown cards on Ultra.
- [ ] 3073. (C) HDR canvas on screens that support it.
- [ ] 3074. (C) Wide-gamut (P3) color for gems and magic where the screen has it.

## C. Materials and surfaces (items 3075–3108, phase 1)

- [x] 3075. (A) Felt mat with a real fibre normal map (ambientCG Fabric).
  Done: 1.125.0. Settings → Playmats → Green felt.
- [x] 3076. (A) Worn leather edge with creases for the table rim.
  Done: 1.125.0. The rim of the default skin; also a table top and a playmat.
- [x] 3077. (A) Oiled walnut as a table choice.
  Done: 1.125.0. Settings → Table top.
- [x] 3078. (A) Slate table with chalky scratches.
  Done: 1.125.0. Settings → Table top; also the ruins.
- [x] 3079. (A) Hammered copper trim for the fire battlefield.
  Done: 1.125.0. Rims in Ember caldera.
- [ ] 3080. (A) Brushed steel trim for artifact decks.
- [x] 3081. (A) Aged bronze with green patina for the ruins.
  Done: 1.125.0. Rims in Ancient ruins.
- [x] 3082. (A) Cracked obsidian for the volcano's rim.
  Done: 1.125.0. The ground and rocks of Ember caldera, and the ground of Nightmare hollow.
- [x] 3083. (A) Snow with sparkle grains.
  Done: 1.125.0. On the snow and rocks of Frozen reach. No sparkle grains yet.
- [x] 3084. (A) Wet sand with ripple lines.
  Done: 1.125.0. The ground of Sunken deep.
- [x] 3085. (A) Mossy bark for forest props.
  Done: 1.125.0. The forest's trunks.
- [ ] 3086. (A) Bone and horn for the dark battlefield.
- [ ] 3087. (A) Woven silk mat with an anisotropic sheen.
- [ ] 3088. (A) Parchment for counters, notes and scrolls.
  Open: there is a parchment playmat (1.125.0); counters, notes and scrolls are not made of it yet.
- [x] 3089. (A) Old gold leaf that has flaked at corners.
  Done: 1.125.0. Rims in Celestial court.
- [x] 3090. (C) Triplanar mapping so props need no unwrapped textures.
  Done: 1.125.0. `shaders3.js`, props of kind 6.
- [ ] 3091. (C) Parallax depth on stone joints and planks.
- [ ] 3092. (C) Detail textures that fade in when the camera is near.
- [ ] 3093. (C) Large-scale variation to hide repeating tiles.
- [ ] 3094. (C) Curvature wear: edges lighter, hollows darker.
- [ ] 3095. (C) Crystal shader with inner fire and thickness.
- [ ] 3096. (C) Ice shader with cracks at two depths.
- [ ] 3097. (C) Lava shader with a cooling crust that breaks near impacts.
- [ ] 3098. (C) Magic metal whose engraved lines fill with light.
- [ ] 3099. (C) Living wood whose grain glows when green mana is made.
- [ ] 3100. (C) Shadow stuff: a surface that swallows light at its rim.
- [ ] 3101. (C) Pearl and opal with view-dependent color.
- [ ] 3102. (C) Stained glass for the hall's windows.
- [ ] 3103. (C) Velvet for card trays with a bright grazing edge.
- [ ] 3104. (C) Subsurface glow for wax candles.
- [ ] 3105. (C) Translucent leaves lit from behind.
- [ ] 3106. (C) Burnt surface that keeps ember lines for a few seconds.
- [ ] 3107. (C) Frosted surface that thaws from the middle.
- [ ] 3108. (C) Dust on idle props that puffs when the table shakes.

## D. Cards as physical objects (items 3109–3153, phase 1)

- [ ] 3109. (C) Paper layers visible on the card's side: white, blue core, white.
- [ ] 3110. (C) Slight natural bow, different per card.
- [ ] 3111. (C) Corner lift when you pick a card up by its corner.
- [ ] 3112. (C) Air cushion: a dropped card slows just above the table.
- [ ] 3113. (C) Cards slide a few pixels after landing and settle.
- [ ] 3114. (C) Neighbours shift a little when a card lands beside them.
- [ ] 3115. (C) Flick spin for cards sent to the graveyard.
- [ ] 3116. (C) Riffle shuffle with two packets that interleave.
- [ ] 3117. (C) Bridge finish after the riffle.
- [ ] 3118. (C) Overhand shuffle for quick shuffles.
- [ ] 3119. (C) Library thickness that matches the exact number of cards.
- [ ] 3120. (C) Untidy graveyard: each card rests at its own small angle.
- [ ] 3121. (C) Exile pile that floats a finger above the table.
- [ ] 3122. (C) Command zone pedestal carved to match the battlefield.
- [ ] 3123. (C) Draw: the top card peels, bends and turns toward you.
- [ ] 3124. (C) Opening hand dealt in turn order around the table.
- [ ] 3125. (C) Hand cards that part to make room for the one you point at.
- [ ] 3126. (C) Hand sway that follows the pointer with a soft delay.
- [ ] 3127. (C) Card back relief with a pressed emblem of our own design.
- [ ] 3128. (C) Ten more card backs, drawn by our own tool.
- [ ] 3129. (C) Sleeves with a clear rim and a glare line.
- [ ] 3130. (C) Matte, gloss and textured sleeve finishes.
- [ ] 3131. (C) Foil pattern: galaxy sparkle.
- [ ] 3132. (C) Foil pattern: fine rays from the art's centre.
- [ ] 3133. (C) Foil pattern: ripple.
- [ ] 3134. (C) Foil pattern: oil film.
- [ ] 3135. (C) Foil pattern: shattered glass.
- [ ] 3136. (C) Cold gold print on legends' name lines.
- [ ] 3137. (C) Raised ink on borderless cards.
- [ ] 3138. (C) Glow-in-the-dark ink on the dark battlefield.
- [ ] 3139. (C) Enchanted cards whose frame breathes light.
- [ ] 3140. (C) Artifact cards with a metal rim.
- [ ] 3141. (C) Land cards with a stone rim.
- [ ] 3142. (C) Saga cards with a parchment curl at the foot.
- [ ] 3143. (C) Tokens on thinner stock with rounded coins at the corner.
- [ ] 3144. (C) Copies shown as clear glass duplicates.
- [ ] 3145. (C) Face-down cards wrapped in slow mist.
- [ ] 3146. (C) Phased-out cards as line drawings of light.
- [ ] 3147. (C) Double-faced cards with both pictures ready, so the flip never shows a blank.
- [ ] 3148. (C) Meld: two cards lock with a seam of light into one large card.
- [ ] 3149. (C) Attached Auras laid like a veil over the card.
- [ ] 3150. (C) Attached Equipment hung at the card's side.
- [ ] 3151. (C) Stack of same tokens as a neat fan with a count.
- [ ] 3152. (C) Battle cards laid sideways on a small war table.
- [ ] 3153. (C) Worn corners on cards that have fought many times this game.

## E. Living art and depth (items 3154–3188, phase 2)

- [x] 3154. (C) Card pictures are never bent, moved or stretched inside the frame.
  Done: 1.123.1. The art movement of 1.112.0 is now light and small glints over the picture, resting creature cards stay flat, and `tests/three.mjs` checks it. The rest of this section still waits for the owner to read Scryfall's page.
- [ ] 3155. (C) Two-layer parallax using that depth.
- [ ] 3156. (C) Depth map made once per card from brightness, blur and position, and saved.
- [ ] 3157. (C) Figure lifted off the background on borderless cards.
- [ ] 3158. (C) Figure's shadow on its own background.
- [ ] 3159. (C) Sky area drifts slowly in landscapes.
- [ ] 3160. (C) Water area ripples.
- [ ] 3161. (C) Fire area flickers and lights the frame.
- [ ] 3162. (C) Eyes catch a glint once in a while.
- [ ] 3163. (C) Metal area glints as the card tilts.
- [ ] 3164. (C) Snow falls inside snowy art.
- [ ] 3165. (C) Rain falls inside stormy art.
- [ ] 3166. (C) Embers rise inside burning art.
- [ ] 3167. (C) Mist rolls inside graveyard art.
- [ ] 3168. (C) Leaves drift inside forest art.
- [ ] 3169. (C) Stars twinkle inside cosmic art.
- [ ] 3170. (C) Lightning blinks inside storm art.
- [ ] 3171. (C) Runes glow inside spell art.
- [ ] 3172. (C) Hair and cloth sway by a small warp field.
- [ ] 3173. (C) Art breaks the frame for a moment when a creature attacks.
- [ ] 3174. (C) Art darkens and cracks as damage builds up.
- [ ] 3175. (C) Art goes pale when a creature loses its abilities.
- [ ] 3176. (C) Art turns golden while indestructible.
- [ ] 3177. (C) Art frosts over while the permanent is stunned.
- [ ] 3178. (C) Art greys in place while the permanent is tapped, only slightly.
- [ ] 3179. (C) Main art color picks the glow of its own effects.
- [ ] 3180. (C) Second color picks the sparks.
- [ ] 3181. (C) Color picking skips skin tones and the frame.
- [ ] 3182. (C) Art window becomes a doorway when a commander is cast.
- [ ] 3183. (C) Slow zoom into the art in the large card view.
- [ ] 3184. (C) Art motion follows the "Creature motion" setting.
- [ ] 3185. (C) Art motion stops for cards smaller than 60 pixels.
- [ ] 3186. (C) Artist's name always shown in the large view.
- [ ] 3187. (C) Large view always shows the untouched picture, whole.
- [ ] 3188. (C) Switch to turn off all changes to card art.

## F. Creatures in 3D, by kind (items 3189–3263, phase 3)

- [ ] 3189. (C) Spirit form: a light figure cut from the card's own art rises when a creature attacks, then returns.
- [ ] 3190. (C) Spirit form for legends when they arrive.
- [ ] 3191. (M) Test of ten small rigged models standing on their cards, judged before any more are made.
- [ ] 3192. (C) Setting for figures: off, on arrival, or always.
- [ ] 3193. (C) Skinned mesh drawing with up to 40 bones.
- [ ] 3194. (C) One draw call for many copies of the same figure.
- [ ] 3195. (A) Humanoid clips from Quaternius's Universal Animation Library (CC0) shared by all humanoids.
- [ ] 3196. (A) Knight, mage, rogue and barbarian figures from KayKit (CC0) for matching types.
- [ ] 3197. (C) Figures shown as carved stone or glass pieces, so simple models suit the table.
- [ ] 3198. (C) Figure's tint taken from the card's art.
- [ ] 3199. (M) Dragon: wings unfold, chest glows before the breath.
- [ ] 3200. (M) Drake: smaller and quicker, with a tail flick.
- [ ] 3201. (M) Hydra: one head per +1/+1 counter, up to seven.
- [ ] 3202. (M) Sphinx: folds its paws and turns its head to the active player.
- [ ] 3203. (M) Wurm: bursts from the ground and dives back in.
- [ ] 3204. (M) Angel: wings of light panes that open on arrival.
- [ ] 3205. (M) Demon: horn silhouette in smoke behind the card.
- [ ] 3206. (M) Devil: hops on the spot and leaves singed spots.
- [ ] 3207. (M) Vampire: melts into bats when it moves.
- [ ] 3208. (M) Zombie: a hand claws up over the card's edge.
- [ ] 3209. (M) Skeleton: bones assemble with small clicks.
- [ ] 3210. (M) Ghost: passes through other cards.
- [ ] 3211. (M) Lich: a floating gem circles it.
- [ ] 3212. (M) Mummy: loose wraps trail behind.
- [ ] 3213. (M) Goblin: juggles a lit bomb while idle.
- [ ] 3214. (M) Elf: draws a bow made of light.
- [ ] 3215. (M) Dwarf: hammer sparks on arrival.
- [ ] 3216. (M) Merfolk: water ring around the card.
- [ ] 3217. (M) Kraken: tentacles curl over the board's rim.
- [ ] 3218. (M) Leviathan: a back rises through the ground like a wave.
- [ ] 3219. (M) Shark: a fin circles before it attacks.
- [ ] 3220. (M) Crab: sidesteps when blocking.
- [ ] 3221. (M) Octopus: ink cloud when it leaves.
- [ ] 3222. (M) Turtle: shell closes when it blocks.
- [ ] 3223. (M) Frog: hops to the attack in three jumps.
- [ ] 3224. (M) Snake: coils, then strikes in one frame.
- [ ] 3225. (M) Spider: web lines to nearby cards.
- [ ] 3226. (M) Rat: a line of small shadows runs across the board.
- [ ] 3227. (M) Insect: wing blur and a zigzag path.
- [ ] 3228. (M) Squirrel: acorns scatter when it arrives.
- [ ] 3229. (M) Bat: hangs from the card's top edge while tapped.
- [ ] 3230. (M) Bird: banks in a real curve and lands with a flare.
- [ ] 3231. (M) Phoenix: ash heap that glows again before it returns.
- [ ] 3232. (M) Griffin: dives from off screen.
- [ ] 3233. (M) Pegasus: gallops up a ramp of light.
- [ ] 3234. (M) Unicorn: a trail of small flowers.
- [ ] 3235. (M) Horse: dust from four hoof beats.
- [ ] 3236. (M) Wolf: howls once, and other wolves on the board answer.
- [ ] 3237. (M) Cat: stretches while idle and lands without a sound.
- [ ] 3238. (M) Dog: turns around once before it settles.
- [ ] 3239. (M) Bear: rears up before the swipe.
- [ ] 3240. (M) Boar: ploughs a short furrow.
- [ ] 3241. (M) Elephant: each step rocks nearby cards.
- [ ] 3242. (M) Dinosaur: head comes over the card's edge to roar.
- [ ] 3243. (M) Rhino: lowers its head and gathers speed.
- [ ] 3244. (M) Ape: beats its chest twice.
- [ ] 3245. (M) Elk: antlers grow light like branches.
- [ ] 3246. (M) Fox: leaves a false image behind.
- [ ] 3247. (M) Rabbit: more of them peek out when tokens arrive.
- [ ] 3248. (M) Fungus: caps pop up around the card.
- [ ] 3249. (M) Treefolk: roots grip the table on arrival.
- [ ] 3250. (M) Ooze: spreads, then pulls itself together.
- [ ] 3251. (M) Slivers: spikes ripple through every sliver when one arrives.
- [ ] 3252. (M) Eldrazi: ground near it loses its color.
- [ ] 3253. (M) Golem: plates lock one by one.
- [ ] 3254. (M) Thopter: small rotor and a wobble.
- [ ] 3255. (M) Clockwork: a key turns while it is untapped.
- [ ] 3256. (M) Vehicle: lamps switch on when it is crewed.
- [ ] 3257. (M) Giant: only its boots fit in the picture until the camera pulls back.
- [ ] 3258. (M) Minotaur: stamps, snorts and charges.
- [ ] 3259. (M) Knight: visor shuts when attacking.
- [ ] 3260. (M) Pirate: swings in on a rope.
- [ ] 3261. (M) Ninja: appears from smoke behind the target.
- [ ] 3262. (M) Wizard: pages of light turn around the card.
- [ ] 3263. (M) Faerie: glitter path that spells no words, only loops.

## G. Animation craft (items 3264–3298, phase 1)

- [ ] 3264. (C) Anticipation before every attack: a short pull back.
- [ ] 3265. (C) Follow-through after every hit.
- [ ] 3266. (C) Hit pause of two to four frames on heavy hits.
- [ ] 3267. (C) Weight by mana value: heavy cards start slow and stop hard.
- [ ] 3268. (C) Speed by power and toughness: small and quick, large and slow.
- [ ] 3269. (C) Springs with set damping in place of fixed curves everywhere.
- [ ] 3270. (C) Curved paths that avoid passing over other cards' names.
- [ ] 3271. (C) Secondary motion: counters and Equipment lag behind their card.
- [ ] 3272. (C) Random but steady timing so no two cards move in step.
- [ ] 3273. (C) Waves of motion from the source outward in mass effects.
- [ ] 3274. (C) Cards look toward whoever attacks them.
- [ ] 3275. (C) Creatures lean toward the player they are about to attack.
- [ ] 3276. (C) Flinch direction taken from where the hit came from.
- [ ] 3277. (C) Second hit in a row builds on the first instead of restarting.
- [ ] 3278. (C) Animations that can be cut short cleanly by the next event.
- [ ] 3279. (C) Blend between idle and action over 120 milliseconds.
- [ ] 3280. (C) Idle motion that calms while you are choosing.
- [ ] 3281. (C) Idle motion that wakes a little on your turn.
- [ ] 3282. (C) Rare idles: a special movement about once every two minutes.
- [ ] 3283. (C) Untap step as one smooth wave from left to right.
- [ ] 3284. (C) Tap with a quarter turn that overshoots by three degrees.
- [ ] 3285. (C) Lands tap in a quick ripple when you tap many.
- [ ] 3286. (C) Attackers step forward together, then strike one by one.
- [ ] 3287. (C) Cards sent home bow slightly before they leave.
- [ ] 3288. (C) Copied creature steps out of the original.
- [ ] 3289. (C) Control change: the card is pulled, resists, then gives way.
- [ ] 3290. (C) Sacrifice: the card kneels toward its owner first.
- [ ] 3291. (C) Blink: gone for exactly the time it takes to blink, then back.
- [ ] 3292. (C) Bounce: the card tumbles upward into the hand.
- [ ] 3293. (C) Mill: cards tumble off the library like loose tiles.
- [ ] 3294. (C) Discard: the card is flicked from the hand and turns once.
- [ ] 3295. (C) Scry: cards rise, turn to you and tuck in at the top or bottom.
- [ ] 3296. (C) Motion editor page with sliders for each curve.
- [ ] 3297. (C) Record and compare two versions of a movement side by side.
- [ ] 3298. (C) Shorter versions of every movement for the fast game speeds.

## H. Spell effects (items 3299–3428, phase 2)

- [ ] 3299. (C) Red, small burn: a dart that hisses and leaves one scorch.
- [ ] 3300. (C) Red, large burn: a comet whose size follows the damage.
- [ ] 3301. (C) Red, X burn: charges longer the more mana was paid.
- [ ] 3302. (C) Red, split damage: one bolt that divides on the way.
- [ ] 3303. (C) Red, damage to each creature: a ring of fire rolls over the board.
- [ ] 3304. (C) Red, damage to each opponent: one spark jumps player to player.
- [ ] 3305. (C) Red, artifact removal: the metal glows, sags and drips.
- [ ] 3306. (C) Red, land removal: the ground under the land splits.
- [ ] 3307. (C) Red, haste: heat lines behind the card.
- [ ] 3308. (C) Red, draw and discard: cards burn at one end and appear at the other.
- [ ] 3309. (C) Red, treasure making: coins fly from a small blast.
- [ ] 3310. (C) Red, temporary theft: a burning chain drags the creature over.
- [ ] 3311. (C) Red, power boost: veins of lava across the card.
- [ ] 3312. (C) Red, chain lightning: visible forks to every target.
- [ ] 3313. (C) Red, meteor: shadow on the ground grows before the hit.
- [ ] 3314. (C) Red, volcano: vents open around the board.
- [ ] 3315. (C) Red, chaos effects: dice pips and sparks in a spiral.
- [ ] 3316. (C) Red, copying a spell: twin flames split from one.
- [ ] 3317. (C) Red, fight started by a roar: two shock rings meet.
- [ ] 3318. (C) Red, lingering smoke for a turn after big fires.
- [ ] 3319. (C) Blue, hard counter: the spell freezes, then breaks like glass.
- [ ] 3320. (C) Blue, soft counter: a toll ring closes slowly while payment is possible.
- [ ] 3321. (C) Blue, counter an ability: the thread from its source is cut.
- [ ] 3322. (C) Blue, single bounce: a water spout lifts the card.
- [ ] 3323. (C) Blue, mass bounce: the tide comes in and takes everything out.
- [ ] 3324. (C) Blue, tap down: ice creeps in from the corners.
- [ ] 3325. (C) Blue, stun: a frozen clock over the card.
- [ ] 3326. (C) Blue, draw one: a single page turns to a card.
- [ ] 3327. (C) Blue, draw many: a stream of pages forms a spiral.
- [ ] 3328. (C) Blue, look at the top: a lens opens over the library.
- [ ] 3329. (C) Blue, extra turn: the sun's shadow runs backward.
- [ ] 3330. (C) Blue, copy a creature: mirror rises and the image steps out.
- [ ] 3331. (C) Blue, theft: a puppet string of water.
- [ ] 3332. (C) Blue, transform a creature into something small: a pop of bubbles.
- [ ] 3333. (C) Blue, unblockable: the card turns to ripples.
- [ ] 3334. (C) Blue, flying granted: a wind column under the card.
- [ ] 3335. (C) Blue, mill: ink runs off the cards as they fall.
- [ ] 3336. (C) Blue, storm: clouds gather higher with each spell cast.
- [ ] 3337. (C) Blue, return a spell to hand: the cast plays in reverse.
- [ ] 3338. (C) Blue, phasing: scan lines wash over the permanent.
- [ ] 3339. (C) White, exile: a door of light closes behind the card.
- [ ] 3340. (C) White, exile until this leaves: a cage of light stays in the exiler's color.
- [ ] 3341. (C) White, destroy all: silence, then a white dome.
- [ ] 3342. (C) White, life gain: warm motes flow into the life plate.
- [ ] 3343. (C) White, protection from a color: a pane in that color's opposite.
- [ ] 3344. (C) White, damage prevention: feathers absorb the hit.
- [ ] 3345. (C) White, small army: banners drop, then soldiers.
- [ ] 3346. (C) White, team boost: light passes along the line, card to card.
- [ ] 3347. (C) White, flicker: the card folds into a star and unfolds.
- [ ] 3348. (C) White, rule-setting enchantments: a seal stamped in the table.
- [ ] 3349. (C) White, taxing effects: a scale tips when an opponent pays.
- [ ] 3350. (C) White, remove an enchantment: threads of light unravel.
- [ ] 3351. (C) White, return small creatures: dawn from the graveyard.
- [ ] 3352. (C) White, vow or oath: a ribbon ties two cards.
- [ ] 3353. (C) White, lifelink granted: a golden thread to the life plate.
- [ ] 3354. (C) White, indestructible granted: the card is dipped in gold.
- [ ] 3355. (C) White, tap attackers: a wall of spears of light.
- [ ] 3356. (C) White, equal lands or hands: a level line sweeps the table.
- [ ] 3357. (C) White, angelic arrival: a beam and slow feathers.
- [ ] 3358. (C) White, judgement on one target: a sword falls and stops at the table.
- [ ] 3359. (C) Black, destroy: a hand of shadow closes.
- [ ] 3360. (C) Black, sacrifice forced: the floor under the weakest creature opens.
- [ ] 3361. (C) Black, -X/-X: the card withers from its corners inward.
- [ ] 3362. (C) Black, drain: red threads run from many players to one.
- [ ] 3363. (C) Black, discard: a claw takes a card out of the hand.
- [ ] 3364. (C) Black, tutor: a candle, a whisper and one card out of the dark.
- [ ] 3365. (C) Black, pay life for cards: drops fall on the page and turn to ink.
- [ ] 3366. (C) Black, reanimate: earth breaks and the card climbs out.
- [ ] 3367. (C) Black, mass reanimation: every grave lights up first.
- [ ] 3368. (C) Black, graveyard exile: bones turn to dust and blow away.
- [ ] 3369. (C) Black, curse: a mark burns on the player's plate.
- [ ] 3370. (C) Black, poison: green veins grow under the plate.
- [ ] 3371. (C) Black, plague: spots pass from card to card.
- [ ] 3372. (C) Black, deathtouch granted: dripping rim.
- [ ] 3373. (C) Black, creature becomes a zombie: color drains and eyes light.
- [ ] 3374. (C) Black, sacrifice for profit: the soul pays, coins fall.
- [ ] 3375. (C) Black, demon's bargain: a contract signs itself.
- [ ] 3376. (C) Black, lose half your life: the plate splits down the middle.
- [ ] 3377. (C) Black, night falls: lamps go out one after another.
- [ ] 3378. (C) Black, big finish: total dark for a quarter second, then one outline.
- [ ] 3379. (C) Green, pump: roots lift the card and it grows by its bonus.
- [ ] 3380. (C) Green, trample granted: ground breaks ahead of the card.
- [ ] 3381. (C) Green, fight: two tracks collide in the middle.
- [ ] 3382. (C) Green, bite: jaws of vines snap once.
- [ ] 3383. (C) Green, land search: a seed flies to the land row and sprouts.
- [ ] 3384. (C) Green, mana creature: dew drops roll to the mana pool.
- [ ] 3385. (C) Green, artifact and enchantment removal: ivy crushes it.
- [ ] 3386. (C) Green, tokens: eggs, burrows or seeds by token type.
- [ ] 3387. (C) Green, +1/+1 counters: growth rings.
- [ ] 3388. (C) Green, doubling: every ring splits in two.
- [ ] 3389. (C) Green, team boost: the forest leans over the board.
- [ ] 3390. (C) Green, regrow: the card grows back from its stump.
- [ ] 3391. (C) Green, hexproof: leaves close around the card.
- [ ] 3392. (C) Green, reach or anti-air: thorn spears shoot upward.
- [ ] 3393. (C) Green, prevent combat: tall grass hides everyone.
- [ ] 3394. (C) Green, life gain: rain and small flowers.
- [ ] 3395. (C) Green, creature draw: animal tracks lead to the library.
- [ ] 3396. (C) Green, land creature: the landscape stands up.
- [ ] 3397. (C) Green, huge creature: trees bend away before it arrives.
- [ ] 3398. (C) Green, primal finish: a heartbeat shakes the leaves.
- [ ] 3399. (C) White-blue: ice windows with gold frames.
- [ ] 3400. (C) Blue-black: ink that takes the shape of hands.
- [ ] 3401. (C) Black-red: burning blood and iron hooks.
- [ ] 3402. (C) Red-green: molten claws.
- [ ] 3403. (C) Green-white: blossom storms.
- [ ] 3404. (C) White-black: gilded skull motes and slow bells.
- [ ] 3405. (C) Blue-red: plasma arcs in glass tubes.
- [ ] 3406. (C) Black-green: glowing spores on rot.
- [ ] 3407. (C) Red-white: sunburst shields.
- [ ] 3408. (C) Green-blue: coral that grows in seconds.
- [ ] 3409. (C) Three colors: three streams braid into one.
- [ ] 3410. (C) Four colors: the missing color shows as a gap in the ring.
- [ ] 3411. (C) Five colors: full wheel of light that locks before release.
- [ ] 3412. (C) Colorless: geometry folds in on itself.
- [ ] 3413. (C) Spell copies: each copy a shade paler.
- [ ] 3414. (C) Modal spells: one symbol per chosen mode lights in turn.
- [ ] 3415. (C) Free spells: no mana gather, only a sudden flash.
- [ ] 3416. (C) Uncounterable spells: a hard gold rim on the stack.
- [ ] 3417. (C) Instants: sharp, quick start. Sorceries: slow circle and a word of light.
- [ ] 3418. (C) Failed spells: smoke and a dropped ring.
- [ ] 3419. (C) Targets marked before impact so you can see what will be hit.
- [ ] 3420. (C) Effect size follows the spell's share of the board.
- [ ] 3421. (C) Repeated casts of one card gain small differences.
- [ ] 3422. (C) Last target of a multi-target spell gets the strongest hit.
- [ ] 3423. (C) Marks left by spells fade over two turns.
- [ ] 3424. (C) Marks from different schools mix: water puts out fire, ice cracks on lava.
- [ ] 3425. (C) Table wind from big spells moves dust, flames and leaves.
- [ ] 3426. (C) Text-free runes of our own design, one alphabet per color.
- [ ] 3427. (C) Signature look for the 100 most played spells, designed from their rules and our own ideas.
- [ ] 3428. (C) Preview button in the card window: play this card's effect.

## I. Lands and mana (items 3429–3473, phase 2)

- [ ] 3429. (C) Each basic land raises a small landscape on its card when played.
- [ ] 3430. (C) Plains: wind runs through the grass.
- [ ] 3431. (C) Island: small waves reach the card's rim.
- [ ] 3432. (C) Swamp: bubbles and marsh lights.
- [ ] 3433. (C) Mountain: loose stones roll down.
- [ ] 3434. (C) Forest: tree tops sway and shed a leaf.
- [ ] 3435. (C) Snow lands: breath mist and frost at the rim.
- [ ] 3436. (C) Wastes: grey dust and floating stones.
- [ ] 3437. (C) Deserts: heat haze and moving dunes.
- [ ] 3438. (C) Caves: drips and glowing crystals.
- [ ] 3439. (C) Gates: doors that open when tapped.
- [ ] 3440. (C) Towers and mines that link with light when all are present.
- [ ] 3441. (C) Creature lands: the landscape stands up and lies down again.
- [ ] 3442. (C) Fetch lands: the card turns to dust that leads to the new land.
- [ ] 3443. (C) Dual lands: two landscapes with a soft border.
- [ ] 3444. (C) Tri-lands: three wedges.
- [ ] 3445. (C) Lands of any color: slow rainbow in the water.
- [ ] 3446. (C) Lands that enter tapped: a gate lifts at your untap step.
- [ ] 3447. (C) Lands that hurt you: thorns on the mana drop.
- [ ] 3448. (C) Utility lands: a lit window or lamp.
- [ ] 3449. (C) Legendary lands: a landmark above the horizon.
- [ ] 3450. (C) Bounce lands: the old land floats home.
- [ ] 3451. (C) Storage lands: a well that fills.
- [ ] 3452. (C) Land destroyed: its landscape crumbles.
- [ ] 3453. (C) Many lands: the land row joins into one continuous country.
- [ ] 3454. (C) Land country gains small houses as the game goes on.
- [ ] 3455. (C) Landfall: a ripple through all your land cards.
- [ ] 3456. (C) Mana as a real drop, flame, leaf, spark or skull shape of our own drawing.
- [ ] 3457. (C) Mana flies along a curve to the pool.
- [ ] 3458. (C) Mana pool as a bowl of light beside your portrait.
- [ ] 3459. (C) Floating mana swirls faster near the end of a phase.
- [ ] 3460. (C) Unused mana drips through the table.
- [ ] 3461. (C) Paying: the drops lock into the cost's symbols one by one.
- [ ] 3462. (C) Generic mana shown as clear glass.
- [ ] 3463. (C) Snow mana with frost.
- [ ] 3464. (C) Colorless mana with facets.
- [ ] 3465. (C) Phyrexian payment: a drop of life turns black.
- [ ] 3466. (C) Large payments (10 or more) pull in light from the whole table.
- [ ] 3467. (C) Mana doubling: every drop splits.
- [ ] 3468. (C) Mana rocks: the gem on the card empties and fills again.
- [ ] 3469. (C) Mana creature: breath in the mana's color.
- [ ] 3470. (C) Treasure: the coin spins, melts and becomes mana.
- [ ] 3471. (C) Ritual: a short column of black or red flame.
- [ ] 3472. (C) Cost reduction: symbols crumble off the cost.
- [ ] 3473. (C) Tax: extra symbols clamp onto the cost with a lock.

## J. Artifacts, enchantments, planeswalkers and tokens (items 3474–3523, phase 2)

- [ ] 3474. (M) Swords: a real blade floats over the wearer.
- [ ] 3475. (M) Shields: a real shield turns toward attackers.
- [ ] 3476. (M) Boots: dust or wing beats at the card's foot.
- [ ] 3477. (M) Cloaks: cloth simulated over the card's top edge.
- [ ] 3478. (M) Helmets and crowns above the card.
- [ ] 3479. (M) Rings that circle the card slowly.
- [ ] 3480. (M) Lanterns that light their neighbours.
- [ ] 3481. (M) Books that open when used.
- [ ] 3482. (M) Potions that empty.
- [ ] 3483. (M) Orbs with moving weather inside.
- [ ] 3484. (M) Keys that turn in the air.
- [ ] 3485. (M) Skulls whose eyes light on use.
- [ ] 3486. (M) Clocks that show the turn number.
- [ ] 3487. (M) Statues that crumble when destroyed.
- [ ] 3488. (M) Ships and carriages as small models when crewed.
- [ ] 3489. (C) Equip: the item flies in an arc and snaps to its new wearer.
- [ ] 3490. (C) Unattached Equipment lies on the ground at rest.
- [ ] 3491. (C) Artifact set: pieces of a known trio hum together.
- [ ] 3492. (C) Artifact destroyed: splits into its own parts, not general shards.
- [ ] 3493. (C) Artifact token making: small forge glow.
- [ ] 3494. (C) Aura for good: soft halo that follows breathing.
- [ ] 3495. (C) Aura for ill: chains, thorns or tar by color.
- [ ] 3496. (C) Global enchantment: changes one small thing about the whole board's light.
- [ ] 3497. (C) Enchantment count: constellation points link as you add more.
- [ ] 3498. (C) Curse on a player: a crow, a crack or a cloud at the portrait.
- [ ] 3499. (C) Saga: pages turn with each chapter and pictures light in order.
- [ ] 3500. (C) Class: a new badge per level.
- [ ] 3501. (C) Room: the unlocked door stands open.
- [ ] 3502. (C) Case: pinned clues that connect when solved.
- [ ] 3503. (C) Shrines: each one adds a lit lamp to the row.
- [ ] 3504. (C) Enchantment creature: starry inside where the light falls.
- [ ] 3505. (C) Planeswalker arrival: a tear in the air with their color's world behind.
- [ ] 3506. (C) Planeswalker loyalty as orbiting stones.
- [ ] 3507. (C) Plus ability: stones gather. Minus ability: stones are thrown.
- [ ] 3508. (C) Ultimate: all stones burst and the board's light changes for the turn.
- [ ] 3509. (C) Low loyalty: the planeswalker flickers.
- [ ] 3510. (C) Planeswalker leaves: they step back through the tear.
- [ ] 3511. (C) Emblem: a seal set into your side of the table.
- [ ] 3512. (C) Clue: magnifying glass that finds the card it draws.
- [ ] 3513. (C) Food: warm steam and a crumb trail.
- [ ] 3514. (C) Blood: a vial that tips.
- [ ] 3515. (C) Map: folds open and marks the target.
- [ ] 3516. (C) Powerstone: inner light that dims when tapped.
- [ ] 3517. (C) Gold: melts instead of spinning.
- [ ] 3518. (C) Shard and scrap tokens glint in small heaps.
- [ ] 3519. (C) Role tokens as small stage masks.
- [ ] 3520. (C) Token crowd: over 20 of a kind become a marching group with one count.
- [ ] 3521. (C) Token's death in a crowd removes one figure, not the whole group.
- [ ] 3522. (C) Day/night card as a small sun and moon model.
- [ ] 3523. (C) Monarch's crown as a real 3D crown that travels between players.

## K. Combat choreography (items 3524–3563, phase 2)

- [ ] 3524. (C) Battle line: attackers form up in the middle between the two boards.
- [ ] 3525. (C) Drum beat timing: strikes land on a steady rhythm.
- [ ] 3526. (C) Order of strikes from weakest to strongest for a build-up.
- [ ] 3527. (C) Blockers step in front of the player they defend.
- [ ] 3528. (C) Double block: the two blockers close in from both sides.
- [ ] 3529. (C) Clash point sparks shaped by both creatures' materials.
- [ ] 3530. (C) Weapon arcs for creatures that carry Equipment.
- [ ] 3531. (C) Shield face appears at the angle of the hit.
- [ ] 3532. (C) Claw marks for beasts.
- [ ] 3533. (C) Bite marks for snakes, spiders and vampires.
- [ ] 3534. (C) Bruise ring for blunt hits.
- [ ] 3535. (C) Arrow volley for archers.
- [ ] 3536. (C) Stone throw for giants.
- [ ] 3537. (C) Breath cone that sweeps across several blockers.
- [ ] 3538. (C) Death of both fighters shown in one shared break.
- [ ] 3539. (C) Survivor shakes off dust.
- [ ] 3540. (C) Wounded creatures lean until end of turn.
- [ ] 3541. (C) Overkill: the loser flies farther the more damage is left over.
- [ ] 3542. (C) Zero damage: a dull tap and a puff.
- [ ] 3543. (C) Prevented damage breaks on a pane of light.
- [ ] 3544. (C) Player portrait shakes by the share of life lost.
- [ ] 3545. (C) Cracks grow on the life plate below ten life.
- [ ] 3546. (C) Cracks heal when life goes up again.
- [ ] 3547. (C) Commander's hit leaves its emblem on the loser's plate for the turn.
- [ ] 3548. (C) Shield wall look when five or more creatures block.
- [ ] 3549. (C) Stampede look when ten or more creatures attack.
- [ ] 3550. (C) Air raid look when all attackers fly.
- [ ] 3551. (C) Lone attacker gets a spotlight.
- [ ] 3552. (C) Attack on several players splits the line into columns.
- [ ] 3553. (C) Banner in the attacker's color over each column.
- [ ] 3554. (C) Planeswalker under attack draws its loyalty in as a shield.
- [ ] 3555. (C) Battle under attack loses pieces of its wall.
- [ ] 3556. (C) Removed attacker leaves an empty, fading outline.
- [ ] 3557. (C) Flash blocker drops in from above.
- [ ] 3558. (C) Trick in combat: time slows for a third of a second.
- [ ] 3559. (C) Fog rolls over the line and muffles every strike.
- [ ] 3560. (C) Second combat repeats with a redder sky.
- [ ] 3561. (C) After combat the line walks home instead of snapping back.
- [ ] 3562. (C) Skip key plays the rest of combat in half a second.
- [ ] 3563. (C) Combat summary: small totals drift to each player at the end.

## L. Battlefields and weather (items 3564–3638, phase 2)

- [ ] 3564. (C) Elder forest: deer at the far trees that look up at loud spells.
- [ ] 3565. (C) Elder forest: sun moves across the clearing during the game.
- [ ] 3566. (C) Elder forest: mushrooms glow brighter at night.
- [ ] 3567. (C) Elder forest: a stream beside the table.
- [ ] 3568. (C) Elder forest: branches sway with table wind.
- [ ] 3569. (C) Ember caldera: lava rises with total damage dealt.
- [ ] 3570. (C) Ember caldera: bridges of cooled stone between boards.
- [ ] 3571. (C) Ember caldera: far eruptions on eliminations.
- [ ] 3572. (C) Ember caldera: sparks bounce on the ground.
- [ ] 3573. (C) Ember caldera: ash falls after board wipes.
- [ ] 3574. (C) Frozen reach: aurora takes the active player's colors.
- [ ] 3575. (C) Frozen reach: ice cracks under heavy creatures.
- [ ] 3576. (C) Frozen reach: snowdrifts at the table's foot.
- [ ] 3577. (C) Frozen reach: breath in the cold from large beasts.
- [ ] 3578. (C) Frozen reach: icicles fall when the table shakes.
- [ ] 3579. (C) Arcane sanctum: books drift between shelves.
- [ ] 3580. (C) Arcane sanctum: floor runes show the current phase.
- [ ] 3581. (C) Arcane sanctum: an orrery turns once per round.
- [ ] 3582. (C) Arcane sanctum: glass columns fill with spent mana.
- [ ] 3583. (C) Arcane sanctum: chalk circles draw themselves for big spells.
- [ ] 3584. (C) Nightmare hollow: grave lights equal to cards in graveyards.
- [ ] 3585. (C) Nightmare hollow: something moves behind the trees, rarely.
- [ ] 3586. (C) Nightmare hollow: gate creaks open on reanimation.
- [ ] 3587. (C) Nightmare hollow: ravens leave when a player falls.
- [ ] 3588. (C) Nightmare hollow: moon changes phase with rounds.
- [ ] 3589. (C) Celestial court: clouds below the table's rim.
- [ ] 3590. (C) Celestial court: statues turn toward the leader.
- [ ] 3591. (C) Celestial court: bells swing on life gain.
- [ ] 3592. (C) Celestial court: banners in each player's colors.
- [ ] 3593. (C) Celestial court: gold dust settles after victories.
- [ ] 3594. (C) Sunken deep: a whale passes far away.
- [ ] 3595. (C) Sunken deep: fish scatter at impacts.
- [ ] 3596. (C) Sunken deep: bubbles rise from tapped lands.
- [ ] 3597. (C) Sunken deep: light dims with depth as rounds go by.
- [ ] 3598. (C) Sunken deep: a wreck whose lamps still work.
- [ ] 3599. (C) Ancient ruins: pillars lose pieces on heavy hits.
- [ ] 3600. (C) Ancient ruins: ivy grows with green spells.
- [ ] 3601. (C) Ancient ruins: old mechanisms wake for artifact decks.
- [ ] 3602. (C) Ancient ruins: dust shafts through a broken roof.
- [ ] 3603. (C) Ancient ruins: carvings that show the players' symbols.
- [ ] 3604. (M) New: tavern table with hearth, mugs and quiet guests.
- [ ] 3605. (M) New: great library with ladders and candle rows.
- [ ] 3606. (M) New: ship's deck on a rolling sea.
- [ ] 3607. (M) New: sky island among storm clouds.
- [ ] 3608. (M) New: desert camp under stars.
- [ ] 3609. (M) New: goblin workshop full of moving parts.
- [ ] 3610. (M) New: royal arena with a crowd that reacts.
- [ ] 3611. (M) New: crystal cavern with an underground lake.
- [ ] 3612. (M) New: autumn grove with falling leaves.
- [ ] 3613. (M) New: spring garden with petals and a pond.
- [ ] 3614. (M) New: haunted ballroom with dancing lights.
- [ ] 3615. (M) New: clock tower among the gears.
- [ ] 3616. (M) New: moon surface with a planet in the sky.
- [ ] 3617. (M) New: swamp village on stilts.
- [ ] 3618. (M) New: mountain monastery in the snow at dawn.
- [ ] 3619. (M) New: machine foundry with molten metal.
- [ ] 3620. (M) New: fairground at night.
- [ ] 3621. (M) New: jungle temple in the rain.
- [ ] 3622. (M) New: starfield void with floating stones.
- [ ] 3623. (M) New: plain playroom with a wooden table and a window.
- [ ] 3624. (C) Rain that wets the table and beads on sleeves.
- [ ] 3625. (C) Thunderstorm that builds with the spell count.
- [ ] 3626. (C) Fog that thickens as fewer cards are played.
- [ ] 3627. (C) Wind direction shared by leaves, flames, cloth and smoke.
- [ ] 3628. (C) Time of day that follows the game's length.
- [ ] 3629. (C) Time of day that follows your own clock, as a choice.
- [ ] 3630. (C) Two battlefields that blend at the border between players.
- [ ] 3631. (C) Each player's side dressed in their commander's colors.
- [ ] 3632. (C) Small animals: a cat, moth or beetle by battlefield, off by choice.
- [ ] 3633. (C) Props that can be clicked for a small reaction.
- [ ] 3634. (C) Table shape: round for four, long for two.
- [ ] 3635. (C) Battlefield damage carries through the game and resets for the next.
- [ ] 3636. (C) Season variants by date, with an off switch.
- [ ] 3637. (C) Battlefield editor: pick ground, sky, props, weather and light.
- [ ] 3638. (C) Share a battlefield as a short text code.

## M. Camera and direction (items 3639–3672, phase 2)

- [ ] 3639. (C) Opening shot: glide from the horizon down to your seat, skippable.
- [ ] 3640. (C) Introduction of each commander while hands are dealt.
- [ ] 3641. (C) Camera rests lower on your turn and higher on others' turns.
- [ ] 3642. (C) Soft look toward the board being hovered.
- [ ] 3643. (C) Follow shot for a thrown spell in Cinematic.
- [ ] 3644. (C) Side shot for a single duel in Cinematic.
- [ ] 3645. (C) Overhead shot for board wipes.
- [ ] 3646. (C) Slow push in while a counterspell war goes on.
- [ ] 3647. (C) Close-up for a commander's lethal hit.
- [ ] 3648. (C) Shake by noise with separate turn and shift, never random jumps.
- [ ] 3649. (C) Shake strength slider from none to full.
- [ ] 3650. (C) Shake direction follows the hit.
- [ ] 3651. (C) Zoom to one player's board by double-clicking the portrait.
- [ ] 3652. (C) Return to rest within half a second when you must act.
- [ ] 3653. (C) Never move while you hold a card or choose a target.
- [ ] 3654. (C) Free camera in replays.
- [ ] 3655. (C) Saved camera positions in replays.
- [ ] 3656. (C) Photo mode: hide the interface, move freely, save a picture.
- [ ] 3657. (C) Photo mode: light, focus and frame choices.
- [ ] 3658. (C) Replay director picks shots by importance.
- [ ] 3659. (C) Save a short clip of a replay with the browser's own recorder.
- [ ] 3660. (C) Slow motion for the final hit in replays.
- [ ] 3661. (C) Spectator camera that turns to the active player.
- [ ] 3662. (C) Seat view: see the table from any player's side in AI games.
- [ ] 3663. (C) Camera limits so cards never leave the screen.
- [ ] 3664. (C) Touch: two fingers to zoom and turn.
- [ ] 3665. (C) Gamepad stick to look around.
- [ ] 3666. (C) Focus pull from hand to board when a card is played.
- [ ] 3667. (C) Wide-screen framing uses the side space for scenery.
- [ ] 3668. (C) Tall-screen framing stacks boards without shrinking cards.
- [ ] 3669. (C) Vertical parallax with the page's scroll in menus.
- [ ] 3670. (C) Priority list so only one camera move plays at once.
- [ ] 3671. (C) Test: after any shot the camera is exactly back at rest.
- [ ] 3672. (C) Test: cards under the pointer stay clickable during every shot.

## N. Interface in 3D (items 3673–3721, phase 2)

- [ ] 3673. (C) Start menu to table in one unbroken camera move.
- [ ] 3674. (C) Deck choice as deck boxes on a shelf.
- [ ] 3675. (C) Deck box opens and shows the commander standing.
- [ ] 3676. (C) Deck box wear and ribbons by games played.
- [ ] 3677. (C) 3D card in the deck builder's inspector: turn it, tilt it, see its foil.
- [ ] 3678. (C) Deck builder stacks as real piles by mana value.
- [ ] 3679. (C) Mana curve as glass columns that fill.
- [ ] 3680. (C) Color wheel in the builder that turns to the deck's colors.
- [ ] 3681. (C) Collection as binder pages that turn.
- [ ] 3682. (C) Set list as spines on a shelf.
- [ ] 3683. (C) Booster packs that tear along the pointer's path.
- [ ] 3684. (C) Pack cards dealt face down and turned by hand.
- [ ] 3685. (C) Draft table seen from your chair, packs passed by hand.
- [ ] 3686. (C) Commander choice on a stage with their own light.
- [ ] 3687. (C) Opponent choice as seats around the table.
- [ ] 3688. (C) Results: the winner's commander on a podium in the battlefield's light.
- [ ] 3689. (C) Results: life graph drawn as a mountain ridge.
- [ ] 3690. (C) Results: the deciding card stands beside the graph.
- [ ] 3691. (C) Stack as a tower of cards that leans toward you.
- [ ] 3692. (C) Stack threads link each spell to its target.
- [ ] 3693. (C) Stack items glow in their owner's color.
- [ ] 3694. (C) Buttons with a pressed depth and a soft edge light.
- [ ] 3695. (C) Main button glints once when a decision opens.
- [ ] 3696. (C) Phase track as stones that light in turn.
- [ ] 3697. (C) Turn marker as a carved token that slides between players.
- [ ] 3698. (C) Life as a carved plate with rolling digits.
- [ ] 3699. (C) Life change trail: gain rises, loss falls.
- [ ] 3700. (C) Commander damage as small engraved tallies.
- [ ] 3701. (C) Poison as a filling vial of ten marks.
- [ ] 3702. (C) Counters as real beads with numbers.
- [ ] 3703. (C) Portraits as framed medallions with depth.
- [ ] 3704. (C) Active player's frame lit by a moving spark.
- [ ] 3705. (C) Eliminated player's frame cracked and dark.
- [ ] 3706. (C) Priority holder shown by a small floating light.
- [ ] 3707. (C) Prompts slide from the card that asks.
- [ ] 3708. (C) Card choices laid out as a fan above the table.
- [ ] 3709. (C) Library search as a long tray that you scroll.
- [ ] 3710. (C) Graveyard view as cards rising from the ground.
- [ ] 3711. (C) Exile view as cards floating in light.
- [ ] 3712. (C) Tooltips on frosted glass that never cover the card.
- [ ] 3713. (C) Menus with a slight tilt toward the pointer.
- [ ] 3714. (C) Window opening from the button that called it.
- [ ] 3715. (C) Loading: a card being drawn line by line.
- [ ] 3716. (C) Display settings show each change live on a small sample board.
- [ ] 3717. (C) Battlefield choice shows a living thumbnail of each.
- [ ] 3718. (C) Sound settings with a moving level for each group.
- [ ] 3719. (C) Icons redrawn in one hand: same line weight and corner.
- [ ] 3720. (C) Achievements as medals you can turn.
- [ ] 3721. (C) All of it keeps the page's own buttons underneath for keyboard and screen readers.

## O. Creature voices (items 3722–3776, phase 2)

- [ ] 3722. (M) Dragon: low recorded growl under the generated roar.
- [ ] 3723. (C) Dragon: three roars by size.
- [ ] 3724. (M) Wurm: ground rumble before the voice.
- [ ] 3725. (M) Hydra: several voices a little apart.
- [ ] 3726. (M) Angel: two sung notes from a CC0 choir sample.
- [ ] 3727. (M) Demon: reversed breath and a deep pulse.
- [ ] 3728. (C) Devil: short cackle by formant synthesis.
- [ ] 3729. (M) Vampire: a hiss and a flutter of wings.
- [ ] 3730. (M) Zombie: a dry groan, never twice the same.
- [ ] 3731. (C) Skeleton: wooden clicks tuned as bones.
- [ ] 3732. (C) Ghost: a glassy slide with a long tail.
- [ ] 3733. (C) Lich: a whisper in two ears.
- [ ] 3734. (C) Goblin: quick chatter without words.
- [ ] 3735. (C) Elf: bow string and a soft chime.
- [ ] 3736. (M) Dwarf: hammer on anvil.
- [ ] 3737. (C) Merfolk: a call heard through water.
- [ ] 3738. (C) Kraken: a moan so low that it is mostly felt.
- [ ] 3739. (C) Whale: long falling song.
- [ ] 3740. (C) Frog: one croak, answered by others in play.
- [ ] 3741. (M) Snake: rattle, then a strike.
- [ ] 3742. (C) Spider: fine ticking legs.
- [ ] 3743. (M) Rat: squeaks and scurry.
- [ ] 3744. (C) Insect: a buzz that passes from left to right.
- [ ] 3745. (M) Crow: a single caw.
- [ ] 3746. (M) Eagle: a far cry.
- [ ] 3747. (M) Owl: two notes at night.
- [ ] 3748. (C) Bat: clicks at the edge of hearing.
- [ ] 3749. (M) Phoenix: a burning cry that rises.
- [ ] 3750. (M) Horse: hooves and a snort.
- [ ] 3751. (M) Wolf: a howl that carries across the hall.
- [ ] 3752. (M) Cat: large cats growl, small ones chirp.
- [ ] 3753. (M) Dog: one bark on arrival, none when idle.
- [ ] 3754. (M) Bear: a huff and a deep growl.
- [ ] 3755. (M) Boar: grunt and gallop.
- [ ] 3756. (M) Elephant: trumpet and heavy step.
- [ ] 3757. (C) Dinosaur: a chest-deep bellow made of three layers.
- [ ] 3758. (M) Ape: chest beats.
- [ ] 3759. (C) Treefolk: slow wood creaks shaped like speech.
- [ ] 3760. (C) Fungus: soft pops.
- [ ] 3761. (C) Ooze: wet folds and a gulp.
- [ ] 3762. (C) Sliver: a chitter that grows with the number of slivers.
- [ ] 3763. (C) Eldrazi: a chord that bends the music under it.
- [ ] 3764. (C) Golem: stone on stone.
- [ ] 3765. (C) Thopter: small rotor.
- [ ] 3766. (C) Clockwork: ticking that winds down when it dies.
- [ ] 3767. (M) Vehicle: engine or creaking wheels by its name.
- [ ] 3768. (C) Giant: slow steps before the voice.
- [ ] 3769. (M) Knight: plate armor and a drawn sword.
- [ ] 3770. (C) Wizard: a sung vowel in the color's mode.
- [ ] 3771. (C) Faerie: laughing bells.
- [ ] 3772. (C) Every voice has at least four variants.
- [ ] 3773. (C) Pitch by toughness, loudness by power.
- [ ] 3774. (C) Death version of each voice: shorter and falling.
- [ ] 3775. (C) At most two voices at once; the largest creature wins.
- [ ] 3776. (C) Voices switch of its own in Sound settings.

## P. Spell, card and object sounds (items 3777–3821, phase 1)

- [x] 3777. (M) Card slide recordings: eight variants from CC0 packs.
  Done: 1.126.0. Eight slides for drawing a card, five shoves and pulls for turning and discarding.
- [ ] 3778. (M) Card place recordings: six variants by speed.
  Open: four landings since 1.126.0 (the pack has four); not chosen by speed yet.
- [x] 3779. (M) Real riffle shuffle under the generated one.
  Done: 1.126.0. Two parts of a real shuffle over the made one.
- [ ] 3780. (M) Sleeved and bare card versions.
- [x] 3781. (M) Coins and beads for counters.
  Done: 1.126.0. Chips, for counters put on and taken off.
- [ ] 3782. (M) Dice on wood, stone and felt.
  Open: four recorded throws since 1.126.0, on one surface; Impact Sounds has wood, metal and stone.
- [ ] 3783. (C) Sound of landing changes with the battlefield's ground.
- [ ] 3784. (C) Four layers for every impact: click, body, crunch, tail.
- [ ] 3785. (C) Fire: crackle layer whose density follows the damage.
- [ ] 3786. (C) Fire: pressure thump before large blasts.
- [ ] 3787. (C) Lightning: snap first, roll after, by distance.
- [ ] 3788. (C) Ice: stretch, crack, then falling pieces.
- [ ] 3789. (C) Water: real movement of bubbles in pitch.
- [ ] 3790. (C) Wind: moving whistle for flying creatures.
- [ ] 3791. (C) Earth: low slide and small stones.
- [ ] 3792. (C) Light: rising glass harmonics.
- [ ] 3793. (C) Shadow: sound sucked inward before the hit.
- [ ] 3794. (C) Vines: fast fibre snaps.
- [ ] 3795. (C) Metal: struck-bar model with real overtones.
- [ ] 3796. (C) Glass: break with separate falling notes.
- [ ] 3797. (C) Counterspell: the cast's own sound reversed and cut off.
- [ ] 3798. (C) Spell on the stack: a held note that waits.
- [ ] 3799. (C) Stack of several: the held notes form a chord.
- [ ] 3800. (C) Resolve: the chord comes to rest.
- [ ] 3801. (C) Fizzle: the chord sours.
- [ ] 3802. (C) Mana: five tones that harmonize in any mix.
- [ ] 3803. (C) Mana payment climbs a scale to the total.
- [ ] 3804. (C) Ramp: a low note joins for each extra land.
- [ ] 3805. (C) Tokens: a run of soft hits, not one repeated sound.
- [ ] 3806. (C) Board wipe: half a second of silence before the blow.
- [ ] 3807. (C) Big creature: the hall answers with an echo.
- [ ] 3808. (C) Repeated triggers rise by small steps in pitch.
- [ ] 3809. (C) Long loops blend into one steady shimmer.
- [ ] 3810. (C) Exile: the tail is cut by a closing door.
- [ ] 3811. (C) Death: tail falls in pitch by the card's size.
- [ ] 3812. (C) Return from the grave: the death sound in reverse.
- [ ] 3813. (C) Equipment: metal, leather or cloth by its name.
- [ ] 3814. (C) Planeswalker: a chord of its own from its colors.
- [ ] 3815. (C) Legend's arrival: four-note motif made from the card's name.
- [ ] 3816. (C) Commander's motif returns each time it is cast, fuller each time.
- [ ] 3817. (C) Life loss: a heartbeat under ten life, slow and quiet.
- [ ] 3818. (C) Extra turn: ticking that runs backward.
- [ ] 3819. (C) Hover sounds softer the faster you move.
- [ ] 3820. (C) Button sounds share the skin's material.
- [ ] 3821. (C) Every common sound has six variants or more.

## Q. Ambience (items 3822–3855, phase 3)

- [ ] 3822. (M) Forest: birds by day, crickets by night.
- [ ] 3823. (C) Forest: leaves that answer to the wind.
- [ ] 3824. (M) Stream recording placed to one side.
- [ ] 3825. (C) Volcano: slow bubbling with distance.
- [ ] 3826. (C) Volcano: far rumbles that never hide a cue.
- [ ] 3827. (C) Ice: wind with thin whistles.
- [ ] 3828. (C) Ice: deep cracks from below, rare.
- [ ] 3829. (C) Sanctum: humming glass in tune with the music.
- [ ] 3830. (C) Sanctum: turning pages.
- [ ] 3831. (C) Hollow: dripping and a loose gate.
- [ ] 3832. (M) Hollow: an owl far away.
- [ ] 3833. (C) Court: high bells on the wind.
- [ ] 3834. (C) Court: soft steps in a large hall.
- [ ] 3835. (C) Deep: muffled surf overhead.
- [ ] 3836. (C) Deep: whale song every few minutes.
- [ ] 3837. (C) Ruins: sand and small stones.
- [ ] 3838. (C) Ruins: old mechanisms that turn over once.
- [ ] 3839. (M) Tavern: low murmur, mugs and fire.
- [ ] 3840. (M) Ship: timber, rope and water.
- [ ] 3841. (M) Desert: tent cloth and night insects.
- [ ] 3842. (M) Arena crowd that follows the score.
- [ ] 3843. (C) Crowd holds its breath when lethal damage is on the stack.
- [ ] 3844. (M) Rain on leaves, stone or wood by place.
- [ ] 3845. (M) Thunder with real distance delay.
- [ ] 3846. (C) Ambience thins out while you think.
- [ ] 3847. (C) Ambience darkens as players fall.
- [ ] 3848. (C) No loop shorter than three minutes repeats exactly.
- [ ] 3849. (C) Small events placed around you, not only left and right.
- [ ] 3850. (C) Ambience fades in over four seconds and never starts at once.
- [ ] 3851. (C) Ambience has its own volume.
- [ ] 3852. (C) Menu ambience for the day's battlefield.
- [ ] 3853. (C) Quiet mode: ambience only, no effects.
- [ ] 3854. (C) Ambience for each skin's hall.
- [ ] 3855. (C) Test: ambience stays at least 18 dB below the cues.

## R. Mixing and space (items 3856–3880, phase 1)

- [ ] 3856. (C) HRTF placement for headphones.
- [ ] 3857. (C) Speaker or headphones choice.
- [ ] 3858. (C) Room echo computed per battlefield: hall, cave, open air, water.
- [ ] 3859. (A) Compare the generated echoes with CC0 room recordings.
- [ ] 3860. (C) Early echoes from the table for closeness.
- [ ] 3861. (C) Air absorption: far sounds lose their highs.
- [ ] 3862. (C) Low cut on small speakers with a harmonic hint of the bass.
- [ ] 3863. (C) Night mode: smaller difference between quiet and loud.
- [ ] 3864. (C) True peak limit at -1 dB.
- [ ] 3865. (C) Target loudness of -18 LUFS for a normal turn.
- [ ] 3866. (C) Frequency slots: voice, impact, music and ambience each get room.
- [ ] 3867. (C) Key sounds push others down for a moment, by importance.
- [ ] 3868. (C) Grain cloud for swarms at a fixed cost.
- [ ] 3869. (C) Sounds made ahead of time in a worker, so none is late.
- [ ] 3870. (C) Most used sounds ready before the first turn.
- [ ] 3871. (C) Sound memory limit with least-used first out.
- [ ] 3872. (C) Start time matched to the picture within 20 milliseconds.
- [ ] 3873. (C) Delay setting for Bluetooth headphones.
- [ ] 3874. (C) Mono choice that loses no cue.
- [ ] 3875. (C) Left/right balance.
- [ ] 3876. (C) Record ten seconds of a storm in tests and check for clipping.
- [ ] 3877. (C) Spectrum pictures of every sound in the review page.
- [ ] 3878. (C) Listening sheet: the owner rates each sound, and low scores become work items.
- [ ] 3879. (C) A/B button between two versions in the review page.
- [ ] 3880. (C) Sound stays steady when the page drops frames.

## S. Music with real instruments (items 3881–3905, phase 3)

- [ ] 3881. (A) Strings, brass, winds and percussion from VSCO 2 Community Edition (CC0), after checking each file's origin.
- [ ] 3882. (C) Small sampler: pitch, loudness layers, loops and release.
- [ ] 3883. (C) Generated and sampled instruments blend, so missing samples are never heard as gaps.
- [ ] 3884. (C) Main theme of our own, eight bars, used across the game.
- [ ] 3885. (C) Main theme in a version for each color.
- [ ] 3886. (C) Forest: harp, wooden flute and low strings.
- [ ] 3887. (C) Volcano: low brass and struck metal.
- [ ] 3888. (C) Ice: bowed glass and high strings.
- [ ] 3889. (C) Sanctum: celesta and slow organ.
- [ ] 3890. (C) Hollow: solo cello and detuned piano.
- [ ] 3891. (C) Court: choir and horns.
- [ ] 3892. (C) Deep: soft pads and slow harp.
- [ ] 3893. (C) Ruins: lute and hand drums.
- [ ] 3894. (C) Tavern: fiddle and small drum.
- [ ] 3895. (C) Layers join with the board's total power.
- [ ] 3896. (C) Layers drop away after a board wipe.
- [ ] 3897. (C) Changes happen on the bar line.
- [ ] 3898. (C) Effects tuned to the music's current chord.
- [ ] 3899. (C) Commander's four notes woven into the theme when it attacks.
- [ ] 3900. (C) Hit points of a big combat fall on the beat.
- [ ] 3901. (C) Last two players: tempo rises slightly.
- [ ] 3902. (C) Victory variation by the winner's colors.
- [ ] 3903. (C) Defeat variation that stays kind.
- [ ] 3904. (C) Humanized timing and loudness.
- [ ] 3905. (C) Save a generated piece as a sound file for yourself.

## T. Big moments (items 3906–3935, phase 3)

- [ ] 3906. (C) Lethal damage: everything slows as the last point falls.
- [ ] 3907. (C) Win by combat: the board's creatures salute.
- [ ] 3908. (C) Win by combo: every piece lights in the order it worked.
- [ ] 3909. (C) Win by milling: the last card turns to dust.
- [ ] 3910. (C) Win by poison: the vial overflows.
- [ ] 3911. (C) Win by commander damage: the emblem fills the plate.
- [ ] 3912. (C) Win by an alternate condition: the card itself takes the stage.
- [ ] 3913. (C) Draw game: all lamps dim together.
- [ ] 3914. (C) Loss: a quiet close that lets you look at the board.
- [ ] 3915. (C) Elimination: their side of the table goes dark and cools.
- [ ] 3916. (C) Eliminated player's permanents leave as one drifting cloud.
- [ ] 3917. (C) Last two players: the table closes in between them.
- [ ] 3918. (C) Comeback from under five life: light returns to your side.
- [ ] 3919. (C) First blood: a small mark in the log and on the table.
- [ ] 3920. (C) Largest hit of the game: the number stays carved in the ground.
- [ ] 3921. (C) Tenth spell in a turn: the sky turns.
- [ ] 3922. (C) Twentieth token: the ground trembles with steps.
- [ ] 3923. (C) Board of 50 or more power: a warning hum for everyone.
- [ ] 3924. (C) Counterspell war of three or more: a duel of beams.
- [ ] 3925. (C) Commander's third cast: a grander arrival.
- [ ] 3926. (C) Commander's death: the emblem falls and rolls home.
- [ ] 3927. (C) All commanders in play: four lights meet in the middle.
- [ ] 3928. (C) Extra turn chain: rings of clocks.
- [ ] 3929. (C) Board wipe aftermath: smoke clears to an empty field for a second.
- [ ] 3930. (C) Miracle draw that saves you: the card glows before you turn it.
- [ ] 3931. (C) Perfect block that kills without loss: a shield chime.
- [ ] 3932. (C) Alliance or vote results: ribbons between players.
- [ ] 3933. (C) Long game (over 15 rounds): the place shows its age.
- [ ] 3934. (C) Your 100th game with a deck: the deck box turns gold.
- [ ] 3935. (C) End credits of the game: a slow pass over its five best moments.

## U. Performance, comfort, tools and tests (items 3936–4000, phase 1)

- [ ] 3936. (C) Measure on integrated graphics and set Auto's steps from real numbers.
  Open: needs a computer with integrated graphics. The first-start test (3937) picks a level there until then; its limits (12 and 22 ms) are a guess.
- [x] 3937. (C) Short graphics test on first start, 3 seconds, with a clear result.
  Done: 1.124.0. the first game on a graphics card is timed for three seconds; Settings shows the result and Auto starts there. **Check this device** tests again.
- [x] 3938. (C) Dynamic picture size: drop to 70% in heavy frames and return.
  Done: 1.124.0. Auto goes to 85% and 70% before it lowers the level, and grows back when it is calm.
- [x] 3939. (C) GPU time queries to find the costly pass.
  Done: 1.124.0. shadows, front, table and glow, where the browser tells (`GpuTimer`). On the test PC glow is the costly one: 2.4 of 4.0 ms.
- [ ] 3940. (C) Draw all cards in one call from a texture array.
- [ ] 3941. (C) Skip cards hidden behind windows.
- [ ] 3942. (C) Skip idle work when nothing on the table changed.
- [ ] 3943. (C) Level of detail: far props use a quarter of the points.
- [x] 3944. (C) Compile shaders in the background, so the first spell never stutters.
  Done: already there (1.112.0, `prepare` in `gl3.js`).
- [x] 3945. (C) Upload card pictures in small slices per frame.
  Done: 1.124.0. pictures are read in the background and handed over for about 3 ms a frame; one picture is still handed over whole.
- [ ] 3946. (C) Compressed textures on the graphics card where supported.
- [ ] 3947. (C) Particle simulation on the graphics card for storms over 10,000.
- [ ] 3948. (C) Render in a worker with an offscreen canvas where supported.
- [ ] 3949. (C) Battery mode by the device's own power state.
- [x] 3950. (C) Pause drawing in a hidden tab, and catch up without a burst.
  Done: already there (1.112.0, `frame()`): a hidden tab draws nothing and its time is not caught up.
- [x] 3951. (C) Survive a lost graphics context without a reload.
  Done: already there (1.112.0); measured now: drawing again 0.12 to 0.15 s after the card came back.
- [x] 3952. (C) Test for lost context in the middle of a storm.
  Done: 1.124.0. `tests/steady3d.mjs`.
- [x] 3953. (C) Memory limit for pictures by the device's memory.
  Done: 1.124.0. 260 pictures, 170 with 4 GB, 100 with 2 GB; a picture in use is never thrown out.
- [x] 3954. (C) Frame graph overlay for reports.
  Done: 1.124.0. Settings → 3D and graphics → More → Frame graph.
- [x] 3955. (C) "Copy graphics report" button with no personal details.
  Done: 1.124.0. Settings → 3D and graphics → More.
- [ ] 3956. (C) WebGPU path as an experiment behind a setting.
- [x] 3957. (C) WebGL 2 stays the main path until WebGPU matches it in tests.
  Done: so it is; there is no WebGPU path yet (3956).
- [ ] 3958. (C) 3D on tablets, tested at 768 and 1024 pixels wide.
- [ ] 3959. (C) 3D light version for strong phones, off by default.
- [ ] 3960. (C) Three-hour soak test with memory readings.
- [x] 3961. (C) Flash limit: never more than three flashes a second, checked by a test.
  Done: 1.124.0. counted by place, in real time (`FlashGuard`); tests in `three.mjs` and `steady3d.mjs`.
- [x] 3962. (C) Flash test measures brightness changes over the whole screen.
  Done: 1.124.0. `tests/steady3d.mjs` measures the picture itself. Before: 4 a second in a storm and a five-color wipe; now 3.
- [x] 3963. (C) Wrath of God's flash capped at a comfortable level by default.
  Done: 1.124.0. quickest rise of the whole screen from 0.34 to 0.13 in a tenth of a second.
- [ ] 3964. (C) Reduced motion keeps meaning: fades in place of moves.
- [x] 3965. (C) Motion comfort: a still horizon option.
  Done: 1.124.0. Settings → Camera drift: Off (no drift, lean, zoom or shake).
- [ ] 3966. (C) Particle density slider separate from quality.
  Open: Particles (Many, Some, Few) is separate from the quality, but it is not a slider.
- [ ] 3967. (C) Color-blind safe effects: each school has its own shape as well as color.
- [x] 3968. (C) Patterns on attack and block ribbons, not color alone.
  Done: already there: attacks flow, blocks are a dashed double line, targets are dots.
- [ ] 3969. (C) High-contrast 3D: outlines and plain ground.
- [x] 3970. (C) Larger damage numbers setting.
  Done: 1.124.0. Settings → Damage numbers.
- [x] 3971. (C) Damage numbers stay longer setting.
  Done: 1.124.0. Settings → Numbers stay.
- [x] 3972. (C) Captions for sounds that carry information.
  Done: 1.124.0. 36 sounds in words (Settings → Comfort and access); they show with the sound off too.
- [x] 3973. (C) Captions say where the sound came from.
  Done: 1.124.0. near or far, left, middle or right.
- [ ] 3974. (C) Vibration patterns on phones for the main cues.
- [x] 3975. (C) Calm preset: soft sounds, no shake, no flashes, slow motion.
  Done: 1.124.0. Settings → 3D style.
- [x] 3976. (C) Spectacle preset: everything on.
  Done: 1.124.0. Settings → 3D style.
- [ ] 3977. (C) Classic preset: the look of 1.111.0.
- [ ] 3978. (C) Per-effect switch list for people who dislike one thing.
- [ ] 3979. (C) Text on cards never covered by an effect for over half a second.
- [ ] 3980. (C) Test: every prompt stays readable during the largest storm.
- [ ] 3981. (C) Effect workshop page: pick a card, play, change values, save.
- [ ] 3982. (C) Effect recipes as data files with a checker.
- [ ] 3983. (C) Card look overrides as data for cards the reader gets wrong.
- [x] 3984. (C) Give a school to the 67 snapshot spells that have none now.
  Done: 1.124.0. five new pictures (bend, blink, glimpse, silence, rally) and better reading; none of the 3,500 is left without one.
- [x] 3985. (C) Report of the 500 most played cards and the effect each gets.
  Done: 1.124.0. `node tools/effects-report.mjs` writes `tests/effects-report.md`.
- [ ] 3986. (C) Screenshot tests with a small allowed difference.
- [ ] 3987. (C) Same seed gives the same picture, so screenshots can be compared.
- [x] 3988. (C) Benchmark history file, with a warning when a level gets 15% slower.
  Done: 1.124.0. `--history tests/bench3d-history.json`.
- [ ] 3989. (C) Benchmark for the start menu's scene.
- [x] 3990. (C) Benchmark with 200 and 400 permanents.
  Done: 1.124.0. `--cards 200` and `400`: at High 4.0 and 5.4 ms a quiet frame on the test PC.
- [ ] 3991. (C) Timing test: sound and picture of each cue start together.
- [x] 3992. (C) Fuzz test for the director: random cues in random order.
  Done: 1.124.0. `tests/stage.mjs`, 4,000 cues.
- [x] 3993. (C) Test that every effect ends and frees its lights.
  Done: 1.124.0. `tests/stage.mjs` (fuzz) and `tests/three.mjs`.
- [x] 3994. (C) Test that no effect starts before its cause is in the log.
  Done: 1.124.0. `tests/stage.mjs`, a whole game.
- [x] 3995. (C) Player report button that includes the last ten cues.
  Done: 1.124.0. Report a problem also holds the graphics report.
- [x] 3996. (C) Guide: how to add an effect, with a worked example.
  Done: 1.124.0. `docs/EFFECTS.md`.
- [x] 3997. (C) Guide: how to add a battlefield.
  Done: 1.124.0. `docs/EFFECTS.md`.
- [x] 3998. (C) Guide: how to add a creature kind.
  Done: 1.124.0. `docs/EFFECTS.md`.
- [ ] 3999. (C) Page of all settings with a picture of each choice.
- [ ] 4000. (C) Vote sheet for the owner: keep, change or drop each batch after seeing it.
