# The effect each of the 500 most played cards gets

Made by `node tools/effects-report.mjs`; don't edit it by hand. "School" is what the card's text does (`cardlook3.js`), which chooses the
picture; the colors choose its light. "Arcane" means the reader knows no better than the card's colors.

- Schools: ramp 199, arcane 57, draw 44, burn 32, token 29, destroy 23, counter 15, wipe 12, tutor 12, shield 11, exile 9, pump 9, bounce 8, heal 7, sight 6, reanimate 5, discard 5, regrow 4, silence 4, glimpse 2, bend 2, drain 2, weaken 1, copy 1, rally 1.
- Kinds of creature: mage 25, warrior 13, undead 7, construct 6, beast 6, spirit 6, cosmic 5, bird 3, giant 3, elemental 3, swarm 2, plant 2, sea 2, demon 1, dragon 1, angel 1.
- Spells without a school of their own: 0 of 128.

| # | Card | Shape | Colors | School | Creature kind | More |
|---|---|---|---|---|---|---|
| 1 | Sol Ring | artifact | C | ramp |  |  |
| 2 | Command Tower | land | BGRUW | ramp |  |  |
| 3 | Arcane Signet | artifact | C | ramp |  |  |
| 4 | Exotic Orchard | land | BGRUW | ramp |  | etched |
| 5 | Reliquary Tower | land | C | ramp |  |  |
| 6 | Swords to Plowshares | spell | W | exile |  |  |
| 7 | Swiftfoot Boots | artifact | C | shield |  |  |
| 8 | Lightning Greaves | artifact | C | arcane |  |  |
| 9 | Path of Ancestry | land | BGRUW | ramp |  |  |
| 10 | Path to Exile | spell | W | exile |  |  |
| 11 | Counterspell | spell | U | counter |  |  |
| 12 | Fellwar Stone | artifact | C | ramp |  |  |
| 13 | Rogue's Passage | land | C | ramp |  |  |
| 14 | Evolving Wilds | land | C | ramp |  |  |
| 15 | Cultivate | spell | G | ramp |  |  |
| 16 | Thought Vessel | artifact | C | ramp |  |  |
| 17 | Blasphemous Act | spell | R | wipe |  | etched |
| 18 | Farseek | spell | G | ramp |  |  |
| 19 | Bojuka Bog | land | B | ramp |  |  |
| 20 | Beast Within | spell | G | destroy |  |  |
| 21 | Nature's Lore | spell | G | ramp |  |  |
| 22 | Heroic Intervention | spell | G | shield |  | etched |
| 23 | Rampant Growth | spell | G | ramp |  |  |
| 24 | Chaos Warp | spell | R | glimpse |  | etched |
| 25 | Terramorphic Expanse | land | C | ramp |  |  |
| 26 | Myriad Landscape | land | C | ramp |  |  |
| 27 | Mind Stone | artifact | C | ramp |  |  |
| 28 | An Offer You Can't Refuse | spell | U | counter |  |  |
| 29 | Dark Ritual | spell | B | ramp |  |  |
| 30 | Birds of Paradise | creature | G | ramp | bird | etched |
| 31 | Polluted Delta | land | C | ramp |  | etched |
| 32 | Flooded Strand | land | C | ramp |  | etched |
| 33 | Skullclamp | artifact | C | draw |  | etched |
| 34 | Fabled Passage | land | C | ramp |  | etched |
| 35 | Three Visits | spell | G | ramp |  |  |
| 36 | Kodama's Reach | spell | G | ramp |  |  |
| 37 | Misty Rainforest | land | C | ramp |  | etched |
| 38 | Solemn Simulacrum | creature | C | ramp | construct | etched |
| 39 | Bloodstained Mire | land | C | ramp |  | etched |
| 40 | Windswept Heath | land | C | ramp |  | etched |
| 41 | Rhystic Study | enchantment | U | draw |  | etched |
| 42 | Wooded Foothills | land | C | ramp |  | etched |
| 43 | Verdant Catacombs | land | C | ramp |  | etched |
| 44 | Watery Grave | land | BU | arcane |  | etched |
| 45 | Scalding Tarn | land | C | ramp |  | etched |
| 46 | Marsh Flats | land | C | ramp |  | etched |
| 47 | Arcane Denial | spell | U | counter |  |  |
| 48 | Reanimate | spell | B | reanimate |  | etched |
| 49 | Llanowar Elves | creature | G | ramp | mage |  |
| 50 | Arid Mesa | land | C | ramp |  | etched |
| 51 | Commander's Sphere | artifact | C | ramp |  |  |
| 52 | Negate | spell | U | counter |  |  |
| 53 | Cyclonic Rift | spell | U | bounce |  | holo |
| 54 | Godless Shrine | land | BW | arcane |  | etched |
| 55 | Hallowed Fountain | land | UW | arcane |  | etched |
| 56 | Breeding Pool | land | GU | arcane |  | etched |
| 57 | Steam Vents | land | RU | arcane |  | etched |
| 58 | Generous Gift | spell | W | destroy |  |  |
| 59 | Demonic Tutor | spell | B | tutor |  | holo |
| 60 | Swan Song | spell | U | counter |  | etched |
| 61 | Toxic Deluge | spell | B | wipe |  | etched |
| 62 | Blood Crypt | land | BR | arcane |  | etched |
| 63 | Smothering Tithe | enchantment | W | token |  | holo |
| 64 | Ancient Tomb | land | C | burn |  | etched |
| 65 | Stomping Ground | land | GR | arcane |  | etched |
| 66 | Overgrown Tomb | land | BG | arcane |  | etched |
| 67 | Brainstorm | spell | U | draw |  | throws lightning |
| 68 | Sacred Foundry | land | RW | arcane |  | etched |
| 69 | Deflecting Swat | spell | R | bend |  | etched |
| 70 | Sulfur Falls | land | RU | ramp |  | etched |
| 71 | Urborg, Tomb of Yawgmoth | land | B | arcane |  | legendary, etched |
| 72 | Clifftop Retreat | land | RW | ramp |  | etched |
| 73 | Boseiju, Who Endures | land | G | destroy |  | legendary, etched |
| 74 | Esper Sentinel | creature | W | draw | warrior | etched |
| 75 | Yavimaya, Cradle of Growth | land | G | arcane |  | legendary, etched |
| 76 | Temple Garden | land | GW | arcane |  | etched |
| 77 | Dragonskull Summit | land | BR | ramp |  | etched |
| 78 | Fierce Guardianship | spell | U | counter |  | etched |
| 79 | Temple of the False God | land | C | ramp |  |  |
| 80 | Chromatic Lantern | artifact | C | ramp |  | etched |
| 81 | Glacial Fortress | land | UW | ramp |  | etched |
| 82 | Sunken Hollow | land | BU | arcane |  | etched |
| 83 | Isolated Chapel | land | BW | ramp |  | etched |
| 84 | Cinder Glade | land | GR | arcane |  | etched |
| 85 | Otawara, Soaring City | land | U | bounce |  | legendary, etched |
| 86 | Talisman of Dominance | artifact | C | burn |  |  |
| 87 | Garruk's Uprising | enchantment | G | draw |  |  |
| 88 | Feed the Swarm | spell | B | destroy |  |  |
| 89 | City of Brass | land | BGRUW | burn |  | etched |
| 90 | Smoldering Marsh | land | BR | arcane |  | etched |
| 91 | The One Ring | artifact | C | draw |  | legendary, holo |
| 92 | Frantic Search | spell | U | discard |  |  |
| 93 | Hinterland Harbor | land | GU | ramp |  | etched |
| 94 | Faithless Looting | spell | R | discard |  |  |
| 95 | Vandalblast | spell | R | destroy |  |  |
| 96 | Mystic Remora | enchantment | U | draw |  | etched |
| 97 | Prairie Stream | land | UW | arcane |  | etched |
| 98 | Drowned Catacomb | land | BU | ramp |  | etched |
| 99 | Elvish Mystic | creature | G | ramp | mage |  |
| 100 | Deadly Rollick | spell | B | exile |  | etched |
| 101 | Phyrexian Arena | enchantment | B | draw |  | etched |
| 102 | Jeska's Will | spell | R | ramp |  | etched |
| 103 | Canopy Vista | land | GW | arcane |  | etched |
| 104 | Teferi's Protection | spell | W | shield |  | etched |
| 105 | Propaganda | enchantment | U | arcane |  |  |
| 106 | Woodland Cemetery | land | BG | ramp |  | etched |
| 107 | Cavern of Souls | land | BGRUW | ramp |  | holo |
| 108 | Shivan Reef | land | RU | burn |  | etched |
| 109 | Mana Confluence | land | BGRUW | ramp |  | etched |
| 110 | Battlefield Forge | land | RW | burn |  | etched |
| 111 | Urza's Saga | land | C | token |  | etched |
| 112 | Vampiric Tutor | spell | B | tutor |  | holo |
| 113 | Sakura-Tribe Elder | creature | G | ramp | mage |  |
| 114 | Mana Drain | spell | U | counter |  | holo |
| 115 | Lotus Petal | artifact | C | ramp |  |  |
| 116 | Eternal Witness | creature | G | regrow | mage |  |
| 117 | Assassin's Trophy | spell | BG | destroy |  | etched |
| 118 | Caves of Koilos | land | BW | burn |  | etched |
| 119 | Talisman of Creativity | artifact | C | burn |  |  |
| 120 | Enlightened Tutor | spell | W | tutor |  | etched |
| 121 | Wayfarer's Bauble | artifact | C | ramp |  |  |
| 122 | Talisman of Indulgence | artifact | C | burn |  |  |
| 123 | Black Market Connections | enchantment | B | token |  | etched |
| 124 | Rootbound Crag | land | GR | ramp |  | etched |
| 125 | Victimize | spell | B | reanimate |  |  |
| 126 | Deadly Dispute | spell | B | token |  |  |
| 127 | Sunpetal Grove | land | GW | ramp |  | etched |
| 128 | Roaming Throne | creature | C | arcane | construct | etched |
| 129 | Talisman of Hierarchy | artifact | C | burn |  |  |
| 130 | Ashnod's Altar | artifact | C | ramp |  |  |
| 131 | Talisman of Progress | artifact | C | burn |  |  |
| 132 | Big Score | spell | R | token |  |  |
| 133 | War Room | land | C | ramp |  | etched |
| 134 | Yavimaya Coast | land | GU | burn |  | etched |
| 135 | Llanowar Wastes | land | BG | burn |  | etched |
| 136 | Underground River | land | BU | burn |  | etched |
| 137 | Sulfurous Springs | land | BR | burn |  | etched |
| 138 | Adarkar Wastes | land | UW | burn |  | etched |
| 139 | Abrade | spell | R | burn |  |  |
| 140 | Blood Artist | creature | B | heal | undead |  |
| 141 | Delighted Halfling | creature | G | ramp | warrior | etched |
| 142 | Ponder | spell | U | draw |  |  |
| 143 | Rejuvenating Springs | land | GU | ramp |  | etched |
| 144 | Morphic Pool | land | BU | ramp |  | etched |
| 145 | Talisman of Conviction | artifact | C | burn |  |  |
| 146 | Anguished Unmaking | spell | BW | exile |  | etched |
| 147 | Herald's Horn | artifact | C | sight |  |  |
| 148 | Mana Vault | artifact | C | burn |  | holo |
| 149 | Pongify | spell | U | destroy |  |  |
| 150 | Training Center | land | RU | ramp |  | etched |
| 151 | Chrome Mox | artifact | C | ramp |  | holo |
| 152 | Dimir Signet | artifact | C | ramp |  |  |
| 153 | Lightning Bolt | spell | R | burn |  | throws lightning |
| 154 | Ghostly Prison | enchantment | W | arcane |  |  |
| 155 | Reflecting Pool | land | BGRUW | ramp |  | etched |
| 156 | Luxury Suite | land | BR | ramp |  | etched |
| 157 | Windfall | spell | U | discard |  |  |
| 158 | Nykthos, Shrine to Nyx | land | WUBRG | ramp |  | legendary, etched |
| 159 | Sea of Clouds | land | UW | ramp |  | etched |
| 160 | Mystical Tutor | spell | U | tutor |  | etched |
| 161 | Flawless Maneuver | spell | W | shield |  | etched |
| 162 | Sink into Stupor // Soporific Springs | spell | U | bounce |  |  |
| 163 | Spectator Seating | land | RW | ramp |  | etched |
| 164 | Rakdos Signet | artifact | C | ramp |  |  |
| 165 | Vault of Champions | land | BW | ramp |  | etched |
| 166 | Austere Command | spell | W | wipe |  | etched |
| 167 | Izzet Signet | artifact | C | ramp |  |  |
| 168 | Dreamroot Cascade | land | GU | ramp |  | etched |
| 169 | Worldly Tutor | spell | G | tutor |  | etched |
| 170 | Mystic Sanctuary | land | U | bounce |  |  |
| 171 | Night's Whisper | spell | B | draw |  |  |
| 172 | Undergrowth Stadium | land | BG | ramp |  | etched |
| 173 | Return of the Wildspeaker | spell | G | draw |  | etched |
| 174 | Gemstone Caverns | land | BGRUW | ramp |  | legendary, holo |
| 175 | Three Tree City | land | WUBRG | ramp |  | legendary, etched |
| 176 | Farewell | spell | W | wipe |  | etched |
| 177 | Boros Charm | spell | RW | burn |  | throws fire |
| 178 | Command Beacon | land | C | ramp |  | etched |
| 179 | Stormcarved Coast | land | RU | ramp |  | etched |
| 180 | Akroma's Will | spell | W | pump |  | etched |
| 181 | Doubling Season | enchantment | G | token |  | holo |
| 182 | Hardened Scales | enchantment | G | pump |  | etched |
| 183 | Spire Garden | land | GR | ramp |  | etched |
| 184 | Tireless Provisioner | creature | G | token | warrior |  |
| 185 | Orzhov Signet | artifact | C | ramp |  |  |
| 186 | Idol of Oblivion | artifact | C | token |  | etched |
| 187 | Prismatic Vista | land | C | ramp |  | etched |
| 188 | Buried Ruin | land | C | regrow |  |  |
| 189 | Phyrexian Tower | land | B | ramp |  | legendary, holo |
| 190 | Thran Dynamo | artifact | C | ramp |  |  |
| 191 | Stroke of Midnight | spell | W | destroy |  |  |
| 192 | Storm-Kiln Artist | creature | R | token | mage |  |
| 193 | Fell the Profane // Fell Mire | spell | B | destroy |  |  |
| 194 | Mosswort Bridge | land | G | ramp |  | etched |
| 195 | Mox Amber | artifact | C | ramp |  | legendary, holo |
| 196 | Village Rites | spell | B | draw |  |  |
| 197 | Cabal Coffers | land | B | ramp |  | holo |
| 198 | Patchwork Banner | artifact | C | ramp |  |  |
| 199 | Impact Tremors | enchantment | R | burn |  |  |
| 200 | Force of Will | spell | U | counter |  | holo |
| 201 | Professional Face-Breaker | creature | R | token | warrior | etched |
| 202 | Karn's Bastion | land | C | ramp |  | etched |
| 203 | Bountiful Promenade | land | GW | ramp |  | etched |
| 204 | Rapid Hybridization | spell | U | destroy |  |  |
| 205 | Azorius Signet | artifact | C | ramp |  |  |
| 206 | Ash Barrens | land | C | ramp |  |  |
| 207 | Preordain | spell | U | draw |  |  |
| 208 | Beast Whisperer | creature | G | draw | mage | etched |
| 209 | Fyndhorn Elves | creature | G | ramp | mage |  |
| 210 | Karplusan Forest | land | GR | burn |  | etched |
| 211 | Thrill of Possibility | spell | R | discard |  |  |
| 212 | Opt | spell | U | draw |  |  |
| 213 | Wild Growth | enchantment | G | ramp |  |  |
| 214 | Ornithopter of Paradise | creature | C | ramp | construct |  |
| 215 | Crop Rotation | spell | G | ramp |  |  |
| 216 | Secluded Courtyard | land | BGRUW | ramp |  |  |
| 217 | Animate Dead | enchantment | B | weaken |  |  |
| 218 | Shipwreck Marsh | land | BU | ramp |  | etched |
| 219 | Rockfall Vale | land | GR | ramp |  | etched |
| 220 | Pitiless Plunderer | creature | B | token | warrior |  |
| 221 | Dovin's Veto | spell | UW | counter |  |  |
| 222 | Rhythm of the Wild | enchantment | GR | silence |  |  |
| 223 | Terminate | spell | BR | destroy |  |  |
| 224 | Brushland | land | GW | burn |  | etched |
| 225 | The Great Henge | artifact | G | ramp |  | legendary, holo |
| 226 | Sensei's Divining Top | artifact | C | draw |  | etched |
| 227 | Mirkwood Bats | creature | B | token | bird |  |
| 228 | Malakir Rebirth // Malakir Mire | spell | B | drain |  |  |
| 229 | Sign in Blood | spell | B | draw |  |  |
| 230 | Zulaport Cutthroat | creature | B | heal | warrior |  |
| 231 | Sword of the Animist | artifact | C | ramp |  | legendary, etched |
| 232 | Mithril Coat | artifact | C | shield |  | legendary, etched |
| 233 | Explore | spell | G | draw |  |  |
| 234 | Rishkar's Expertise | spell | G | draw |  | etched |
| 235 | Growth Spiral | spell | GU | draw |  |  |
| 236 | Gray Merchant of Asphodel | creature | B | heal | undead |  |
| 237 | Gamble | spell | R | tutor |  | etched |
| 238 | Scute Swarm | creature | G | token | swarm | etched |
| 239 | Mox Opal | artifact | C | ramp |  | legendary, holo |
| 240 | Morbid Opportunist | creature | B | draw | warrior |  |
| 241 | Takenuma, Abandoned Mire | land | B | regrow |  | legendary, etched |
| 242 | Mox Diamond | artifact | C | ramp |  | etched |
| 243 | Bloom Tender | creature | G | ramp | mage | holo |
| 244 | Foundry Inspector | creature | C | arcane | construct |  |
| 245 | Unclaimed Territory | land | BGRUW | ramp |  |  |
| 246 | Everflowing Chalice | artifact | C | ramp |  |  |
| 247 | Archmage Emeritus | creature | U | draw | mage | etched |
| 248 | Harrow | spell | G | ramp |  |  |
| 249 | Basilisk Collar | artifact | C | arcane |  | etched |
| 250 | Grand Abolisher | creature | W | silence | mage | holo |
| 251 | Boros Signet | artifact | C | ramp |  |  |
| 252 | Viscera Seer | creature | B | sight | undead |  |
| 253 | Deserted Beach | land | UW | ramp |  | etched |
| 254 | Shattered Sanctum | land | BW | ramp |  | etched |
| 255 | Sundown Pass | land | RW | ramp |  | etched |
| 256 | Sylvan Library | enchantment | G | draw |  | holo |
| 257 | Infernal Grasp | spell | B | destroy |  |  |
| 258 | Academy Manufactor | creature | C | token | construct | etched |
| 259 | Withering Torment | spell | B | destroy |  |  |
| 260 | Untimely Malfunction | spell | R | destroy |  |  |
| 261 | Haunted Ridge | land | BR | ramp |  | etched |
| 262 | Syr Konrad, the Grim | creature | B | burn | warrior | legendary, etched |
| 263 | Orcish Bowmasters | creature | B | burn | warrior | etched |
| 264 | Inventors' Fair | land | C | ramp |  | legendary, etched |
| 265 | Unexpected Windfall | spell | R | token |  |  |
| 266 | Exsanguinate | spell | B | heal |  |  |
| 267 | Panharmonicon | artifact | C | arcane |  | etched |
| 268 | Jet Medallion | artifact | C | arcane |  | etched |
| 269 | Force of Negation | spell | U | counter |  | etched |
| 270 | Diabolic Intent | spell | B | tutor |  | etched |
| 271 | Hullbreaker Horror | creature | U | bounce | cosmic | big entrance, etched |
| 272 | Overgrown Farmland | land | GW | ramp |  | etched |
| 273 | Snap | spell | U | bounce |  |  |
| 274 | Bolas's Citadel | artifact | B | drain |  | legendary, etched |
| 275 | Rugged Prairie | land | RW | ramp |  | etched |
| 276 | Inspiring Call | spell | G | draw |  |  |
| 277 | Etali, Primal Storm | creature | R | glimpse | giant | legendary, etched |
| 278 | Darksteel Citadel | land | C | ramp |  |  |
| 279 | Ragavan, Nimble Pilferer | creature | R | token | beast | legendary, holo |
| 280 | Aetherize | spell | U | wipe |  |  |
| 281 | Reality Shift | spell | U | exile |  |  |
| 282 | Faerie Mastermind | creature | U | draw | spirit | etched |
| 283 | Seedborn Muse | creature | G | arcane | spirit | etched |
| 284 | Witch Enchanter // Witch-Blessed Meadow | creature | W | destroy | mage |  |
| 285 | Mana Geyser | spell | R | ramp |  |  |
| 286 | Cascade Bluffs | land | RU | ramp |  | etched |
| 287 | Ruby Medallion | artifact | C | arcane |  | etched |
| 288 | Scavenger Grounds | land | C | wipe |  | etched |
| 289 | Choked Estuary | land | BU | ramp |  | etched |
| 290 | Craterhoof Behemoth | creature | G | pump | beast | big entrance, holo |
| 291 | Underground Sea | land | BU | arcane |  | etched |
| 292 | Finale of Devastation | spell | G | tutor |  | holo |
| 293 | Seething Song | spell | R | ramp |  |  |
| 294 | Braids, Arisen Nightmare | creature | B | draw | demon | legendary, etched |
| 295 | Temple of Epiphany | land | RU | ramp |  | etched |
| 296 | Authority of the Consuls | enchantment | W | heal |  | etched |
| 297 | Avenger of Zendikar | creature | G | token | elemental | big entrance, holo |
| 298 | Flooded Grove | land | GU | ramp |  | etched |
| 299 | Seat of the Synod | land | U | ramp |  |  |
| 300 | The Ozolith | artifact | C | arcane |  | legendary, etched |
| 301 | Phyrexian Altar | artifact | C | ramp |  | etched |
| 302 | Shadowspear | artifact | C | pump |  | legendary, etched |
| 303 | Exploration | enchantment | G | ramp |  | etched |
| 304 | Flusterstorm | spell | U | counter |  | throws lightning, etched |
| 305 | Skyshroud Claim | spell | G | ramp |  |  |
| 306 | Urza's Incubator | artifact | C | arcane |  | etched |
| 307 | Temple of Silence | land | BW | ramp |  | etched |
| 308 | Phyrexian Metamorph | creature | U | copy | cosmic | etched |
| 309 | Fetid Heath | land | BW | ramp |  | etched |
| 310 | Dryad of the Ilysian Grove | creature | G | ramp | plant | etched |
| 311 | Sun Titan | creature | W | reanimate | giant | holo |
| 312 | Foreboding Ruins | land | BR | ramp |  | etched |
| 313 | Bala Ged Recovery // Bala Ged Sanctuary | spell | G | regrow |  |  |
| 314 | Temple of Enlightenment | land | UW | ramp |  | etched |
| 315 | Entomb | spell | B | tutor |  | etched |
| 316 | Guardian Project | enchantment | G | draw |  | etched |
| 317 | Rakdos Charm | spell | BR | wipe |  | throws fire |
| 318 | Temple of Triumph | land | RW | ramp |  | etched |
| 319 | Simic Growth Chamber | land | GU | ramp |  |  |
| 320 | Harmonize | spell | G | draw |  |  |
| 321 | Jungle Shrine | land | GRW | ramp |  |  |
| 322 | Lotus Cobra | creature | G | ramp | beast | etched |
| 323 | Bastion of Remembrance | enchantment | B | token |  |  |
| 324 | Darkwater Catacombs | land | BU | ramp |  | etched |
| 325 | Decanter of Endless Water | artifact | C | ramp |  |  |
| 326 | Azusa, Lost but Seeking | creature | G | ramp | mage | legendary, etched |
| 327 | Frostboil Snarl | land | RU | ramp |  | etched |
| 328 | Whispersilk Cloak | artifact | C | shield |  |  |
| 329 | Volcanic Island | land | RU | arcane |  | etched |
| 330 | Reclamation Sage | creature | G | destroy | mage |  |
| 331 | Port Town | land | UW | ramp |  | etched |
| 332 | Deathcap Glade | land | BG | ramp |  | etched |
| 333 | Loran of the Third Path | creature | W | destroy | mage | legendary, etched |
| 334 | Kindred Discovery | enchantment | U | draw |  | etched |
| 335 | Temple of Mystery | land | GU | ramp |  | etched |
| 336 | Sevinne's Reclamation | spell | W | reanimate |  | etched |
| 337 | Golgari Rot Farm | land | BG | ramp |  |  |
| 338 | Fortified Village | land | GW | ramp |  | etched |
| 339 | Furycalm Snarl | land | RW | ramp |  | etched |
| 340 | Anger | creature | R | arcane | elemental |  |
| 341 | Skycloud Expanse | land | UW | ramp |  | etched |
| 342 | Tundra | land | UW | arcane |  | etched |
| 343 | Putrefy | spell | BG | destroy |  |  |
| 344 | Damn | spell | B | destroy |  | etched |
| 345 | Utopia Sprawl | enchantment | G | ramp |  |  |
| 346 | Arcane Sanctum | land | BUW | ramp |  |  |
| 347 | Tropical Island | land | GU | arcane |  | etched |
| 348 | Buried Alive | spell | B | tutor |  |  |
| 349 | Sapphire Medallion | artifact | C | arcane |  | etched |
| 350 | Land Tax | enchantment | W | ramp |  | holo |
| 351 | Twilight Mire | land | BG | ramp |  | etched |
| 352 | Consider | spell | U | draw |  |  |
| 353 | Dawn's Truce | spell | W | shield |  | etched |
| 354 | Blackblade Reforged | artifact | C | pump |  | legendary, etched |
| 355 | Ketria Triome | land | GRU | arcane |  | etched |
| 356 | Goldspan Dragon | creature | R | token | dragon | big entrance, holo |
| 357 | Shifting Woodland | land | G | ramp |  | etched |
| 358 | Anointed Procession | enchantment | W | token |  | etched |
| 359 | Aetherflux Reservoir | artifact | C | burn |  | etched |
| 360 | Great Furnace | land | R | ramp |  |  |
| 361 | Baleful Strix | creature | BU | draw | bird | etched |
| 362 | Mistrise Village | land | U | ramp |  | etched |
| 363 | Shamanic Revelation | spell | G | draw |  | etched |
| 364 | Spark Double | creature | U | pump | spirit | etched |
| 365 | Jetmir's Garden | land | GRW | arcane |  | etched |
| 366 | Arena of Glory | land | R | ramp |  | etched |
| 367 | Temple of Deceit | land | BU | ramp |  | etched |
| 368 | Crumbling Necropolis | land | BRU | ramp |  |  |
| 369 | Pact of Negation | spell | U | counter |  | etched |
| 370 | Mystic Monastery | land | RUW | ramp |  |  |
| 371 | Eiganjo, Seat of the Empire | land | W | burn |  | legendary, etched |
| 372 | Badlands | land | BR | arcane |  | etched |
| 373 | Branching Evolution | enchantment | G | pump |  | etched |
| 374 | Scrubland | land | BW | arcane |  | etched |
| 375 | Go for the Throat | spell | B | destroy |  |  |
| 376 | Nomad Outpost | land | BRW | ramp |  |  |
| 377 | Nature's Claim | spell | G | destroy |  |  |
| 378 | Temple of Malady | land | BG | ramp |  | etched |
| 379 | Opulent Palace | land | BGU | ramp |  |  |
| 380 | Vanquisher's Banner | artifact | C | draw |  | etched |
| 381 | Rampaging Baloths | creature | G | token | beast | etched |
| 382 | Spire of Industry | land | BGRUW | ramp |  | etched |
| 383 | Underworld Breach | enchantment | R | arcane |  | etched |
| 384 | Forgotten Ancient | creature | G | pump | elemental | etched |
| 385 | Dimir Aqueduct | land | BU | ramp |  |  |
| 386 | Toski, Bearer of Secrets | creature | G | draw | swarm | legendary, etched |
| 387 | Helm of the Host | artifact | C | token |  | legendary, etched |
| 388 | Damnation | spell | B | wipe |  | etched |
| 389 | Demolition Field | land | C | destroy |  |  |
| 390 | Silence | spell | W | silence |  | etched |
| 391 | Dauthi Voidwalker | creature | B | arcane | warrior | etched |
| 392 | Kutzil, Malamet Exemplar | creature | GW | draw | beast | legendary, etched |
| 393 | Spara's Headquarters | land | GUW | arcane |  | etched |
| 394 | Game Trail | land | GR | ramp |  | etched |
| 395 | Evolution Sage | creature | G | pump | mage |  |
| 396 | Zagoth Triome | land | BGU | arcane |  | etched |
| 397 | Despark | spell | BW | exile |  | throws lightning |
| 398 | Selvala, Heart of the Wilds | creature | G | ramp | warrior | legendary, holo |
| 399 | Kami of Whispered Hopes | creature | G | ramp | spirit |  |
| 400 | Frontier Bivouac | land | GRU | ramp |  |  |
| 401 | Fanatic of Rhonas | creature | G | ramp | mage | etched |
| 402 | Parallel Lives | enchantment | G | token |  | etched |
| 403 | Lotho, Corrupt Shirriff | creature | BW | token | warrior | legendary, etched |
| 404 | Guttersnipe | creature | R | burn | mage |  |
| 405 | Etherium Sculptor | creature | U | arcane | mage |  |
| 406 | Kessig Wolf Run | land | C | ramp |  | etched |
| 407 | Seaside Citadel | land | GUW | ramp |  |  |
| 408 | Warren Soultrader | creature | B | token | undead | etched |
| 409 | High Market | land | C | ramp |  | etched |
| 410 | Gilded Lotus | artifact | C | ramp |  | etched |
| 411 | Mystic Forge | artifact | C | sight |  | etched |
| 412 | Walking Ballista | creature | C | burn | construct | etched |
| 413 | Raffine's Tower | land | BUW | arcane |  | etched |
| 414 | Minas Tirith | land | W | ramp |  | legendary, etched |
| 415 | Demand Answers | spell | R | discard |  |  |
| 416 | Cursed Mirror | artifact | R | ramp |  | etched |
| 417 | Shineshadow Snarl | land | BW | ramp |  | etched |
| 418 | Undercity Sewers | land | BU | sight |  | etched |
| 419 | Bayou | land | BG | arcane |  | etched |
| 420 | Snakeskin Veil | spell | G | shield |  |  |
| 421 | Pearl Medallion | artifact | C | arcane |  | etched |
| 422 | Ephemerate | spell | W | exile |  |  |
| 423 | Orzhov Basilica | land | BW | ramp |  |  |
| 424 | Enduring Vitality | creature | G | ramp | spirit | etched |
| 425 | Psychosis Crawler | creature | C | draw | cosmic | etched |
| 426 | Welcoming Vampire | creature | W | draw | undead | etched |
| 427 | Sungrass Prairie | land | GW | ramp |  | etched |
| 428 | Taiga | land | GR | arcane |  | etched |
| 429 | Urza's Cave | land | C | ramp |  |  |
| 430 | Plateau | land | RW | arcane |  | etched |
| 431 | Mondrak, Glory Dominus | creature | W | arcane | cosmic | legendary, holo |
| 432 | Cabal Ritual | spell | B | ramp |  |  |
| 433 | Unnatural Growth | enchantment | G | rally |  | etched |
| 434 | Dispatch | spell | W | exile |  |  |
| 435 | Simian Spirit Guide | creature | R | ramp | spirit |  |
| 436 | Hall of Heliod's Generosity | land | C | bounce |  | legendary, etched |
| 437 | Shadowblood Ridge | land | BR | ramp |  | etched |
| 438 | Sram, Senior Edificer | creature | W | draw | mage | legendary, etched |
| 439 | Gaea's Cradle | land | G | ramp |  | legendary, etched |
| 440 | Geier Reach Sanitarium | land | C | ramp |  | legendary, etched |
| 441 | Bident of Thassa | artifact | U | draw |  | legendary, etched |
| 442 | Academy Ruins | land | C | bounce |  | legendary, etched |
| 443 | Ohran Frostfang | creature | G | draw | beast | etched |
| 444 | Izzet Boilerworks | land | RU | ramp |  |  |
| 445 | Tainted Wood | land | BG | ramp |  |  |
| 446 | Living Death | spell | B | wipe |  | etched |
| 447 | Disciple of Freyalise // Garden of Freyalise | creature | G | draw | mage |  |
| 448 | Expedition Map | artifact | C | ramp |  |  |
| 449 | Soul Warden | creature | W | heal | mage |  |
| 450 | Ghalta, Primal Hunger | creature | G | arcane | giant | big entrance, legendary, etched |
| 451 | Red Elemental Blast | spell | R | counter |  |  |
| 452 | Savannah | land | GW | arcane |  | etched |
| 453 | Tamiyo's Safekeeping | spell | G | shield |  |  |
| 454 | Tainted Field | land | BW | ramp |  |  |
| 455 | Conjurer's Closet | artifact | C | exile |  | etched |
| 456 | Thassa's Oracle | creature | U | sight | sea | etched |
| 457 | Sheoldred, the Apocalypse | creature | B | draw | cosmic | legendary, holo |
| 458 | Treasure Vault | land | C | token |  | etched |
| 459 | Entish Restoration | spell | G | ramp |  |  |
| 460 | Plaza of Heroes | land | BGRUW | ramp |  | etched |
| 461 | Goblin Bombardment | enchantment | R | burn |  | etched |
| 462 | Fabricate | spell | U | tutor |  |  |
| 463 | Vault of the Archangel | land | C | ramp |  | etched |
| 464 | Supreme Verdict | spell | UW | wipe |  | etched |
| 465 | Chandra's Ignition | spell | R | burn |  | etched |
| 466 | Gruul Turf | land | GR | ramp |  |  |
| 467 | Temple of Malice | land | BR | ramp |  | etched |
| 468 | Commander's Plate | artifact | C | shield |  | holo |
| 469 | Xander's Lounge | land | BRU | arcane |  | etched |
| 470 | Raugrin Triome | land | RUW | arcane |  | etched |
| 471 | Mental Misstep | spell | U | counter |  |  |
| 472 | Accursed Marauder | creature | B | wipe | undead |  |
| 473 | Ancient Den | land | W | ramp |  |  |
| 474 | Indatha Triome | land | BGW | arcane |  | etched |
| 475 | Rise of the Dark Realms | spell | B | reanimate |  | holo |
| 476 | Pyroblast | spell | R | counter |  |  |
| 477 | Azorius Chancery | land | UW | ramp |  |  |
| 478 | Underground Mortuary | land | BG | sight |  | etched |
| 479 | Tatyova, Benthic Druid | creature | GU | draw | sea | legendary, etched |
| 480 | Voice of Victory | creature | W | silence | mage | etched |
| 481 | Talisman of Curiosity | artifact | C | burn |  |  |
| 482 | Vito, Thorn of the Dusk Rose | creature | B | heal | undead | legendary, etched |
| 483 | Faeburrow Elder | creature | GW | ramp | plant | etched |
| 484 | Diabolic Tutor | spell | B | tutor |  |  |
| 485 | Bedevil | spell | BR | destroy |  | etched |
| 486 | Adeline, Resplendent Cathar | creature | W | token | warrior | legendary, etched |
| 487 | Maskwood Nexus | artifact | C | token |  | etched |
| 488 | Culling the Weak | spell | B | ramp |  |  |
| 489 | Savai Triome | land | BRW | arcane |  | etched |
| 490 | Blazemire Verge | land | BR | ramp |  | etched |
| 491 | Read the Bones | spell | B | draw |  |  |
| 492 | Blasphemous Edict | spell | B | wipe |  | etched |
| 493 | Field of the Dead | land | C | token |  | etched |
| 494 | Redirect Lightning | spell | R | bend |  | throws lightning, etched |
| 495 | Avacyn's Pilgrim | creature | G | ramp | mage |  |
| 496 | Tainted Peak | land | BR | ramp |  |  |
| 497 | Ramunap Excavator | creature | G | arcane | mage | etched |
| 498 | Birgi, God of Storytelling // Harnfel, Horn of Bounty | creature | R | ramp | angel | legendary, etched |
| 499 | Bender's Waterskin | artifact | C | ramp |  |  |
| 500 | Mother of Runes | creature | W | shield | mage |  |
