import { analyzeCard } from './effects.js';
// Checks that find a card's reading wrong by comparing its printed words with the reading (moved here from
// tests/coverage.mjs on 2026-12-27). The coverage audit counts a card one of them finds as "incorrect"; from rules 67 the
// game asks them too, so that the second reader (cards67.js) reads that line again.
const RULES = 81;
// (Phase 2E) What a game at the current rules plays: effects kept only for older replays (until <= RULES) and effects of
// a later rules version (since > RULES) are left out of the checks
export const current = x => (Array.isArray(x) ? x.filter(e => !(e && typeof e === 'object' && ((e.until && e.until <= RULES) || (e.since && e.since > RULES)))).map(current)
  : x && typeof x === 'object' && !(x instanceof Set) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, current(v)])) : x);

// Every effect object in a reading (anything with a string `k`), and every field it sets
export const kindsIn = (x, out = new Set(), seen = new Set()) => {
  if (!x || typeof x !== 'object' || seen.has(x)) return out;
  seen.add(x);
  if (Array.isArray(x)) { for (const y of x) kindsIn(y, out, seen); return out; }
  if (x instanceof Set) return out;
  if (typeof x.k === 'string') out.add(x.k);
  for (const v of Object.values(x)) kindsIn(v, out, seen);
  return out;
};

// (Phase 2I) Misreadings found by hand: text the reader turns into something different from what is printed. A
// card here is counted as "incorrect" even when every line is read. Each entry is a check on the card's text and
// reading, so it stays true only while the misreading is there (a fixed card drops out by itself).
const lifeKinds = new Set(['loseSelf', 'loseLife', 'drain', 'loseEach', 'drawLose']);
// (studio S2-2) how many modes a reading has: every list of modes in it (fx.modes, etbModes, a modal trigger's)
const modesRead = (x, seen = new Set()) => {
  if (!x || typeof x !== 'object' || seen.has(x) || x instanceof Set) return 0;
  seen.add(x);
  if (Array.isArray(x)) return x.reduce((n, y) => n + modesRead(y, seen), 0);
  return Object.entries(x).reduce((n, [k, v]) => n + (k === 'modes' && Array.isArray(v) && v.every(Array.isArray) ? v.length : modesRead(v, seen)), 0);
};
export const MISREAD = /** @type {{ since?: number, why: string, test: (t: string, fx: any, j: string, card: any) => boolean }[]} */ ( [
  // (card audit, 2026-12-27: Prosperity Tycoon's Mercenary token pumped a creature as it was made)
  { why: 'the ability a token has in quotes is played at once instead of being the token\'s', test: (t, fx, j) => !/"k":"munitions65"/.test(j) && /creates? [^."]*tokens?[^."]* (?:with|has|have) (?:[a-z ,]+ and )?"/.test(t) && !/"text26"|"c50"|"c51"|"(?:tokenText|spawn|kind)"|"cardToken68"/.test(j) },
  // (Phase 7, rules 65) what the Phase 7 samples found, as checks
  // (rules 68, found by comparing samples of the readings with the printed text, 2026-12-27)
  { since: 68, why: 'a discard at random is chosen by the player', test: (t, fx, j) => /discards? (?:a|an|one|two|three|x|\d+) cards? at random/.test(t) && /"k":"(?:discard|discardSelf|loot|rummage)"/.test(j) && !/rand/i.test(j) },
  // (rules 68) "… unless that player pays {2}", "… unless you discard a card", "… unless they control a commander": what is left out is the way out
  { since: 68, why: 'the "unless" of an effect is not read', test: (t, fx, j) => { const l = t.replace(/"[^"]*"/g, '""').split(/\n|\. /).filter(s => /\bunless (?:that player|they|he or she|its controller|any |an opponent|you )/.test(s) && !/can't|counter (?:target|that|it)|enters? (?:the battlefield )?tapped|doesn't untap|don't untap|cumulative|activate|cast (?:this|~)/.test(s));
    if (!l.length) return false; const J = j.replace(/"text\w*":"(?:[^"\\]|\\.)*"/g, ''), pays = l.some(s => /unless (?:\w+ ){1,2}(?:pays?|sacrifices?|discards?|mills?|returns?|removes?) /.test(s));
    return !/unless|"tax":(?:[1-9]|\{|"|true)|taxPower|"op":"(?:pay|own|may|or)"|payOr|"pay[A-Z0-9]/i.test(J) && (pays || !/"cond"|"iff"|"op":"if"/.test(J)); } },
  { since: 68, why: '"the chosen type" is played as every creature type', test: (t, fx) => !!fx.allTypes && /(?:^|\n)~ is the chosen type in addition/.test(t) },
  { since: 70, why: 'a sacrifice "with" something is a sacrifice of anything', test: (t, fx, j) => /sacrifices? an? (?:creature|artifact|permanent) with (?:flying|power|toughness|mana value|a |the )/.test(t) && /"k":"edict"/.test(j) && !/"op":"sac"|"kw"|power|mv|greatest/i.test(j) },
  { since: 70, why: 'what is paid for happens without the payment', test: (t, fx, j) => /"(?:etb|attack|watch|dies|upkeep|endStep|combatDamage)":\[\{/.test(j) && /you may pay (?:\{[^}]+\})+\. (?:when|if) you do,/.test(t) && !/payFor|"pay"|mayCost|payMany|payX|"cost"|costText/i.test(j) },
  { since: 73, why: 'every creature gets the counters, not only those named', test: (t, fx, j) => /counters? on each creature you control (?:with|that) /.test(t) && /"k":"counters","n":[^,]+,"on":"each creature you control"\}/.test(j) },
  { since: 73, why: 'cards discarded count as cycled', test: (t, fx, j) => /whenever you cycle (?:a|another) card/.test(t) && /"ev":"discard"/.test(j) },
  { since: 73, why: "an opponent's tokens lack their abilities", test: (t, fx, j) => /opponent creates [^.]*tokens? with [a-z]/.test(t) && /"k":"oppToken"[^}]*"desc":"[^"]*"\}/.test(j) },
  { since: 73, why: 'a free first spell is read as something the spell does', test: (t, fx, j) => /if ~ is the first spell you've cast this game, you may cast it without/.test(t) && /firstSpell73/.test(j) && !fx.alt67 },
  { since: 73, why: 'the price of ward is played as {2}', test: (t, fx) => /\bward—(?:sacrifice|discard|blight|get|you get|collect|waterbend|pay life equal)/m.test(t) && fx.ward === 2 && !fx.ward73 },
  { since: 72, why: 'any of the cards looked at can be taken', test: (t, fx, j) => /you may (?:reveal|put) an? (?!card\b)[a-z' ,-]+? cards? from among them/.test(t) && /"k":"dig","n":[^,]+,"take":\d+,"types":\[\]/.test(j) },
  { since: 72, why: '"doesn\'t untap if …" is played as never untapping', test: (t, fx) => /^~ doesn't untap during your untap step (?:if|as long as) /m.test(t) && !!fx.noUntap },
  { since: 72, why: 'only the first of two cards is searched for', test: (t, fx, j) => /search your library for a basic [a-z]+ card and a basic [a-z]+ card/.test(t) && /"k":"rampLand","n":1/.test(j) },
  { since: 72, why: 'an emblem happens only once', test: (t, fx) => /emblem with "/.test(t) && !!fx.pw?.some((/** @type {any} */ p) => /emblem with/i.test(p.text || '') && !/emblem/i.test(JSON.stringify(p.effects, (k, v) => (k === 'text' || k === 'uid67' ? undefined : v)))) },
  { since: 75, why: '"enchanted player" is taken for every opponent, or for nobody', test: (t, fx) => /enchanted (?:player|opponent)/.test(t) && /"whose":"opp"|"what":"[^"]*enchanted (?:player|opponent)/.test(JSON.stringify(fx.watch || [])) },
  { since: 78, why: 'cards searched for go to the hand instead of exile', test: (t, fx, j) => /search your library for [^.]*?,? (?:and )?exile (?:it|them|that card|those cards)/.test(t) && !/then shuffle and put|into your hand/.test(t) && /"k":"tutor","bf":false,"top":false,"gy":false/.test(j) && !/"exile":true/.test(j) },
  { since: 72, why: '"−X" is played with X = 0', test: (t, fx) => /^[−-]x: /m.test(t) && !!fx.pw?.some((/** @type {any} */ p) => p.cost === 0 && !p.x68 && /\bx\b/i.test(p.text || '') && t.toLowerCase().includes(`x: ${String(p.text).toLowerCase().slice(0, 12)}`)) },
  { since: 72, why: 'the rows of a die roll are all played', test: (t, fx, j) => /^\d+(?:[—–-]\d+|\+)? \| /m.test(t) && /"k":"roll","d":\d+,"table":\[\]/.test(j) },
  { since: 71, why: 'any creature can be sacrificed for it', test: (t, fx) => /^sacrifice an? (?:creature|artifact) with [a-z]+:/m.test(t) && /^(?:creature|artifact)$/.test(fx.sacOutlet?.what || '') },
  { since: 71, why: 'none of the spell is played', test: (t, fx) => !fx.unread?.length && !!(fx.type?.instant || fx.type?.sorcery) && t.trim().length > 0 && !fx.read67 && !fx.spell?.length && !fx.modes && !Object.entries(fx).some(([k, v]) => !['type', 'subtypes', 'kw', 'unread', 'kwN', 'entersCounters', 'attackTax', 'costs'].includes(k) && v && !(Array.isArray(v) && !v.length) && !(v instanceof Set && !v.size) && !(typeof v === 'object' && !Object.keys(v).length)) },
  { since: 71, why: 'life "for each …" is played as a fixed number', test: (t, fx, j) => /you gain \d+ life for each /.test(t) && /"k":"gain","n":\d/.test(j) && !/"per"|"each"|forEach/i.test(j) },
  { since: 70, why: 'protection is played as hexproof', test: (t, fx, j) => /gains? protection from/.test(t) && !/gains? [^."]*hexproof/.test(t) && /"kw":\["hexproof"\]/.test(j) && !/"prot(?:25|70)?":/.test(j) },
  { since: 70, why: '"can\'t be blocked" is dropped', test: (t, fx, j) => /(?:equipped|enchanted) creature [^.]*and can't be blocked(?:\.|$)/m.test(t) && !/blockable|cant|evas/i.test(j) },
  { since: 70, why: 'cards exiled with it are not remembered', test: (t, fx, j) => /exiled with (?:~|it)\b/.test(t) && /"k":"remove","mode":"exile"/.test(j) && /"with":true/.test(j) },
  { since: 69, why: 'one kicker works as the other', test: (t, fx, j) => /kicked with its/.test(t) && /"c":"kicked"/.test(j) },
  { since: 69, why: 'a counter it enters with needs no condition', test: (t, fx, j) => /~ enters with an? [^.]* counters? on it if /.test(t) && typeof fx.entersCounters === 'number' && fx.entersCounters > 0 && !/"enterCtr"|enterCond|entersIf/.test(j) },
  { since: 69, why: '"for each time it was kicked" is played once', test: (t, fx, j) => /for each time (?:it|~|this spell) was kicked/.test(t) && !/"n":"kicked"|"dyn":"kick|kicks|multikick|perKick/i.test(j) },
  { since: 69, why: 'a cost reduction "for each …" is played as one', test: (t, fx, j) => /spells you cast cost \{\d+\} less to cast for each /.test(t) && !!fx.costReduce && !/per|each|less68/i.test(JSON.stringify(fx.costReduce)) && !/less68/.test(j) },
  { since: 69, why: 'airbending is played as a return to the hand', test: (t, fx, j) => /\bairbend\b/.test(t) && !/airbend/i.test(j) },
  { since: 69, why: 'the permanents that are spared are destroyed too', test: (t, fx, j) => /destroy all (?:other )?[a-z ]+ except/.test(t) && /"k":"wipe"/.test(j) && !/except|spare/i.test(j) },
  { since: 69, why: 'any card comes back, not only the kind printed', test: (t, fx, j) => /return (?:up to one )?target (?:equipment|aura|vehicle|saga)[^.]* card from your graveyard to the battlefield/.test(t) && /"k":"reanimate","any":false,"types":\[\]/.test(j) },
  { since: 69, why: 'a solved Case\'s ability works before it is solved', test: (t, fx, j) => /(?:^|\n)solved — /.test(t) && !/solved69/.test(j) },
  { since: 68, why: 'a Saga chapter does nothing', test: (t, fx, j, card) => !!fx.saga && [...t.matchAll(/(?:^|\n)((?:i|ii|iii|iv|v|vi)(?:, (?:i|ii|iii|iv|v|vi))*) — /g)].some(m => m[1].split(', ').some(k => !fx.saga[['i', 'ii', 'iii', 'iv', 'v', 'vi'].indexOf(k)]?.length)) && card.name !== "Urza's Saga" },
  { since: 68, why: 'what the owner does is done by the controller', test: (t, fx, j) => /(?:~|this \w+)'s owner (?:draws|gains|creates|may|loses|puts)/.test(t.replace(/"[^"]*"/g, '')) && !/own/i.test(j) },
  { since: 68, why: 'a search for a basic land card or another card finds only the land', test: (t, fx, j) => /basic land card or (?:an? )?\w+ card/.test(t) && /"k":"rampLand"/.test(j) },
  { since: 68, why: 'damage to each creature leaves out the players', test: (t, fx, j) => /damage to each (?:other )?creature[^.]* and each (?:player|opponent)/.test(t) && /"k":"sweep"/.test(j) && !/"k":"(?:drain|loseLife|damageEach|burn)|"(?:players|opps|face|each)[A-Za-z0-9]*":(?:true|\d)|"to":"each/.test(j) },
  { why: 'an amount "for each …" is played as one', test: (t, fx, j) => /(?:creates? an? [^."]*token|gains? \d+ life|loses? \d+ life|deals? \d+ damage|gets? [+-]\d+\/[+-]\d+|put an? \+1\/\+1 counter[^."]*) (?:until end of turn )?for each (?!opponent|player|of |other player|target|mode|time)/.test(t.replace(/"[^"]*"/g, '""')) && !/"vigor31"|"attachColors62"|"text26"/.test(j) && !/"per65"|"dyn"|"nPer|"n":"X"|Per\d*"|"per[A-Z]|"entersDyn65"|"k":"(?!do67|aim67)[a-z]\w*(?:5\d|6\d)"|[A-Za-z]Each|"id":|PerOpp|perOpp|countOf|"each/.test(j) },
  { why: 'cards that go back on the library stay in hand', test: (t, fx, j) => /draw [^.]*cards?, then put [^.]*from your hand on (?:top|the bottom) of your library/.test(t) && !/putBack/.test(j) },
  { why: 'a loyalty ability does nothing', test: (t, fx, j) => (fx.pw || []).some((/** @type {any} */ a) => !(a.effects || []).length && !a.c50 && !Object.keys(a).some(k => !['cost', 'effects', 'text'].includes(k))) },
  { why: 'an unread amount', test: (t, fx, j) => /"dyn":"\?"/.test(j) },
  { why: '"target player / each player draws … and loses N life": the life loss (and the target) is not read', test: (t, fx) => /(?:target player|each player|target opponent) draws? [^.]* and loses? (?:\d+|x) life/.test(t) && ![...kindsIn(fx)].some(k => lifeKinds.has(k)) },
  { why: '"protection from colorless or from the color of your choice" is played as hexproof', test: (t, fx, j) => / or from the color of your choice/.test(t) && [...kindsIn(fx)].includes('protect') && !/"prot25":true/.test(j) },
  // (item 213, the 1.31.0 audit) Families where a line counts as read but a condition in it is not in the reading.
  // Word matching against the reading's JSON: a family's cards leave the list when the reader keeps the condition
  // (or marks the line unread). j is the reading as JSON, without its unread list.
  { why: 'an "if" the reader can\'t read (rules 17: that part does nothing and is reported; before: treated as true)', test: (t, fx, j) => /"c":"\?","text":"[^"]*"\}/.test(j) },
  { why: '"X, where X is …" is left as the X paid on casting (plays as 0)', test: (t, fx, j, card) => /where x is/.test(t) && /:"X"/.test(j) && (!/"xw"/.test(j) || /"xw":\{"dyn":"\?"/.test(j)) &&!/\{x\}/i.test(card.manaCost || '') && !/\{x\}/.test(t) && !/"entersX25"/.test(j) },
  { why: 'a counterspell\'s "unless … pays" is not read (a hard counter)', test: (t, fx, j) => /counter target [^.]*unless/.test(t) && !/unless|tax|pay/i.test(j) },
  { why: 'a counterspell\'s mana value limit is not read', test: (t, fx, j) => /counter target [^.]*with mana value/.test(t) && !/"mv"|maxMv|minMv|manaValue|cmc/i.test(j) },
  { why: '"target non<color>" is not read', test: (t, fx, j) => /target non(black|white|blue|red|green)/.test(t) && !/non(black|white|blue|red|green)|notColor|"not":\[[^\]]*"(black|white|blue|red|green)"/i.test(j) },
  { why: '"target nonartifact" is not read', test: (t, fx, j) => /target nonartifact/.test(t) && !/nonartifact|"not":\[[^\]]*"artifact"/i.test(j) },
  { why: '"target … with mana value N or less/greater" is not read', test: (t, fx, j) => /target [a-z ,]*with mana value (\d+|x) or (less|greater)/.test(t) && !/"mv"|maxMv|minMv|manaValue|cmc/i.test(j) },
  { why: '"target creature with power/toughness N or …" is not read', test: (t, fx, j) => /target creature with (power|toughness) (\d+) or (greater|less)/.test(t) && !/power|tough|minP|maxP/i.test(j) },
  { why: '"target attacking/blocking creature" is not read', test: (t, fx, j) => /target (attacking|blocking|attacking or blocking) creature/.test(t) && !/attacking|blocking/i.test(j) },
  { why: '"target (non)legendary" is not read', test: (t, fx, j) => /target (non)?legendary/.test(t) && !/legend/i.test(j) },
  // (item 389) "up to one": read as one target a person may leave out (upTo). Two or more: a copy of the effect for
  // each further target (more); flagged where that is missing (amounts divided among the targets, "up to X")
  { why: '"up to N target" is not read', test: (t, fx, j) => /up to (one|two|three|x) (other )?target/.test(t) && !/upTo|"n":/i.test(j) },
  { why: '"up to two or more targets": only one target is used', test: (t, fx, j) => /"upTo":(?:[2-9]|"X")/.test(j) && !/"more":true/.test(j) },
  // (item 389) not for a fight or bite, whose own creature the engine picks among the caster's (resolve.js 'fight')
  { why: '"target … you control" is not read (a person could aim it at an opponent\'s permanent)', test: (t, fx, j) => /target (creature|permanent|artifact|nonland permanent|land) you control/.test(t) && !/you|own|mine|yours/i.test(j) && !(/target creature you control (?:fights|deals damage equal to its power)/.test(t) && /"k":"fight"/.test(j)) },
  { why: '"until ~ leaves the battlefield" is not read (exiled for good)', test: (t, fx, j) => /until (this [a-z]+|~) leaves the battlefield/.test(t) && !/until|leaves|linked|holds/i.test(j) },
  { why: 'a coin flip is not read', test: (t, fx, j) => /flip a coin/.test(t) && !/coin|flip/i.test(j) },
  // (studio S2-2) Two families the S1-3 sample found: a modal card whose printed "•" modes outnumber the modes read (a
  // mode dropped without being reported: Untimely Malfunction), and "destroy all creatures with …" read as every
  // creature (Austere Command, Elspeth, Sun's Champion)
  { why: 'a modal card with more "•" modes printed than read (a mode is dropped without being reported)', test: (t, fx, j, card) => { const bullets = ((card.text || '').match(/^\s*•/gm) || []).length; const read = modesRead(fx); return bullets > 0 && read > 0 && bullets > read; } },
  { why: '"destroy all creatures with …" is read without its condition (every creature is destroyed)', test: (t, fx, j) => /(?:destroy|exile) all [a-z -]*creatures with\b/.test(t) && /"k":"wipe","mode":"\w+","what":"(?:other )?creatures"/.test(j) },
  // (studio S8-1) The shared misreads the Sprint 7 samples found, for the cards the Sprint 7 fixes don't reach: a handler
  // exists, so without these checks the cards count as full
  { why: '"each other opponent" is read as each opponent (the opponent already dealt damage is hit again)', test: (t, fx, j) => /each other opponent/.test(t) && !/"other62"/.test(j) },
  { why: '"exile ~, then return it to the battlefield transformed" never returns it', test: (t, fx, j) => /exile (?:~|this [a-z]+|it)[^.]*,? then return (?:it|~|him|her|this [a-z]+) to the battlefield transformed/.test(t) && !/"returnXf62"/.test(j) },
  { why: 'warp is played as dash (haste, back to hand) instead of exiled and cast later (702.185a)', test: (t, fx, j) => /(?:^|\n|\. )warp \{/.test(t) && !/"warp62"/.test(j) },
  { why: '"+1/+1 for each color among … permanents" is not counted', test: (t, fx, j) => /gets? \+1\/\+1 for each color among/.test(t) && !/"attachColors62"|color among (?:other )?(?:[a-z ]+ )?permanent/.test(j) },
  // (S8 coverage-auditor: spells have no "mana" field, and a plain addMana is the misread itself)
  { why: '"add {C} for each …" / "an amount of mana equal to …" is read as one mana', test: (t, fx, j) => /(?:^|\n|: )add (?:\{[wubrgc]\} for each|an amount of \{[wubrgc]\} equal to|x mana)/.test(t) && !/"dyn62"|"dyn":|"manaAmt62"|"each62"|"line62"|addManaN/.test(j) },
  // (studio S8, the second unbiased sample: families of the failures, each confirmed by play on several cards)
  { why: '"enchanted/equipped creature gets +N/+N for each …" is read as a flat bonus (and the rest of the line is lost)', test: (t, fx, j) => /(?:^|\n)(?:enchanted|equipped) creature gets [+-]\d+\/[+-]\d+ for each\b/.test(t) && /"attachBuff":\{"p":-?[1-9]/.test(j) && !/"attachPer60"|"attachColors62"|"attachPer64"/.test(j) },
  { why: '"draw a card for each …" draws one card', test: (t, fx, j) => /\bdraws? (?:a|one) card for each\b/.test(t) && /"k":"draw","n":1(?:\}|,(?!"nPer))/.test(j) },
  { why: '"a +1/+1 counter on each <type> you control" goes on each creature', test: (t, fx, j) => /\+1\/\+1 counter on each (?!creature\b|other creature\b|permanent\b|artifact\b)[a-z]+ you control/.test(t) && /"on":"each creature you control"/.test(j) && !/"each64"/.test(j) },
  { why: '"search for up to X basic lands" finds one', test: (t, fx, j) => RULES < 64 && /"k":"rampLand","n":"X"/.test(j) },
  { why: '"untap all <type> you control during each other player\'s untap step" untaps every permanent', test: (t, fx, j) => /untap all (?:artifacts|creatures|lands|nonland permanents) you control during each other player's untap step/.test(t) && /"untapOthers":true/.test(j) && !/"untapOthersCond"|"untapWhat64"/.test(j) },
  { why: 'a legendary instant or sorcery can be cast without a legendary creature or planeswalker (205.4e)', test: (t, fx, j, card) => RULES < 64 && /\blegendary\b.*\b(?:instant|sorcery)\b/i.test(card.typeLine || card.type_line || '') && !/"legendarySpell63"/.test(j) },
  { why: '"… that aren\'t legendary" / "nonlegendary" is dropped from a mass effect', test: (t, fx, j) => /(?:destroy|exile|return) all [a-z ]*(?:that aren't legendary|nonlegendary)/.test(t) && !/legend/i.test(j) },
  { why: '"create a tapped Treasure": the Treasure enters untapped', test: (t, fx, j) => /create (?:a|one|two|three|x|that many) tapped treasure/.test(t) && /"k":"treasure"/.test(j) && !/"tapped":true/.test(j) },
  { why: 'a tutor\'s mana value limit is dropped', test: (t, fx, j) => /search your library for [^.]*with mana value (?:less than (?!or equal to x)[a-z~]|\d+ or less)/.test(t) && /"k":"tutor"/.test(j) && !/"mv|maxMv|manaValue|"cmc|"fit51"/i.test(j) },
  // (studio S9: rampLand X and legendary sorceries are fixed in the engine at rules 64, so those checks stop at 64)
  { why: '"you may play/cast … this turn" is not read', test: (t, fx, j) => /you may (cast|play) (?!an additional land|up to (?:one|two|three) additional lands)[^.]* (this turn|until end of turn|until the end of your next turn)/.test(t) && !/mayPlay|impulse|until|play/i.test(j) && !/"(?:one25|n25|exileOne25|castFrom25)":|"k":"flashTurn"|"flash25":/.test(j) },
  { why: '"enchanted/equipped creature has base power and toughness N/N" is not read', test: (t, fx, j) => /(?:enchanted|equipped) creature has base power and toughness/.test(t.replace(/"[^"]*"/g, '')) && !/"attachSet":\{|"base"/.test(j) },
  { why: 'the name chosen as it enters does not decide which ability it has', test: (t, fx, j) => /(?:^|\n)as ~ enters, choose [\w' ]+ or [\w' ]+\.?\n•/.test(t) && !/"chose/.test(j.replace(/"chooses":"[^"]*"/, '')) },
]);

// Verbs and what a reading that kept them must hold somewhere: "draw three cards, then discard one of them" read as only a
// draw loses the discard without any unread word. Asked for every action joined by "then", "and" or a comma.
const VERBS = /** @type {Record<string, RegExp>} */ ({
  double: /dbl|doub|twice/i, sacrifice: /sac|edict|grave|annih/i, discard: /disc|loot|rummage|wheel|redraw|cycle/i, draw: /draw|loot|wheel|cantrip|connive/i, untap: /untap|seedborn/i, tap: /tap|freeze|stun/i, destroy: /destroy|wipe|remove/i,
  exile: /exile|impulse|flicker|blink|plot|hideaway|cascade|discover|delve|escape|foretell|suspend/i, create: /token|treasure|clue|food|blood|germ|incub|amass|copy|role|map|powerstone|junk|gold|shard|rings65/i, mill: /mill|gy/i, scry: /scry/i, surveil: /surveil/i,
  lose: /lose|drain|life|kw|strip|humil|loss/i, gain: /gain|life|kw|drain|steal|control|threaten|protect|pump|evade|grant|give|haste/i, return: /return|reanim|bounce|regrow|flicker|blink|recur|raise|undy|persist|gy|toHand|home|untilLeaves|brago/i, fight: /fight/i,
  populate: /populate/i, proliferate: /prolif/i, attach: /attach|equip/i, transform: /transform|flip|xf/i, goad: /goad/i, investigate: /clue|invest/i, amass: /amass/i, connive: /conniv/i, manifest: /manif/i, incubate: /incub/i, explore: /explor/i, regenerate: /regen/i, detain: /detain/i });
const STEMS = Object.keys(VERBS).map(v => (v === 'scry' ? 'scr(?:y|ies)' : v + '(?:s|es)?')).join('|');
const JOINED = new RegExp(`(?:, then |, and then |, and | and then | and |, )(?:(?:you|that player|they|its controller) )?(${STEMS})\\b(?! (?:step|counter|token|trigger))`, 'g');
/** (rules 68) and the verb a sentence starts with: "discard any number of cards, then draw that many cards" */
const FIRST = new RegExp(`(?:^|\\. |, |— )(?:you may |then |that player |you |each player |each opponent |target player |target opponent )?(discard|mill|sacrifice|exile|destroy|goad|fight|proliferate|populate|investigate|manifest|regenerate|transform|untap|scry|surveil)s?\\b(?! (?:step|counter|token|trigger|outlet|zone|it unless|~ unless))`, 'g');
/** the actions printed that nothing in the reading stands for @param {string} t @param {any} fx @returns {string[]} */
export function lostActions(t, fx, ver = 68) {
  const read = new Set([...(fx.read67 || []), ...(fx.unread || [])]), out = [];
  const j = JSON.stringify(current({ ...fx, unread: null, type: null, read67: null }), (k, v) => (k === 'text' || k === 'uid67' || k === 'desc' ? undefined : v instanceof Set ? [...v] : v));
  for (const l of t.split('\n')) {
    if (read.has(l) || read.has(l.trim())) continue;
    const s = l.replace(/"[^"]*"/g, '""').replace(/^[^:]*: /, '');
    if (ver >= 68) for (const m of s.matchAll(FIRST)) { const v = Object.keys(VERBS).find(x => m[1].startsWith(x.replace(/y$/, ''))); if (v && !VERBS[v].test(j)) out.push(v); }
    for (const m of s.matchAll(JOINED)) { const v = Object.keys(VERBS).find(x => m[1].startsWith(x.replace(/y$/, ''))); if (v && !VERBS[v].test(j)) out.push(v); }
  }
  return out;
}

/** (rules 68) the same for each line alone, so that another line's effect can't stand for a lost one, and triggers with two
 * events of which one is read @param {string} t @param {any} card @returns {string[]} */
export function lineLosses(t, card, now = card.fx) {
  // (a line corrected after the first reader, by cards51.js, cards65.js or an entry, isn't what it reads now)
  const KEYS = ['spell', 'etb', 'watch', 'attack', 'dies', 'upkeep', 'endstep', 'combatDamage', 'landfall', 'abilities', 'pw', 'saga'], str = (/** @type {any} */ x) => JSON.stringify(x, (k, v) => (k === 'text' ? undefined : v instanceof Set ? [...v] : v)), whole = str(now);
  if (now.ov52) return [];
  const ls = t.split('\n').map(l => l.trim()).filter(Boolean); if (ls.length < 2 && !/ and whenever |you attack with/.test(t)) return [];
  const out = [], raw = String(card.text || '').replace(/\([^)]*\)/g, '').split('\n').map(l => l.trim()).filter(Boolean);
  for (const l of ls) {
    if (/^•|^\+ |^level|^[ivx, ]+ — |^\d+[+-]|^\{p\}/.test(l)) continue; const alone = Object.create(card); Object.defineProperty(alone, 'text', { value: raw.length === ls.length ? raw[ls.indexOf(l)] : l, enumerable: true, writable: true, configurable: true });
    let fx; try { fx = analyzeCard(alone); } catch { continue; }
    if (fx.unread?.length || fx.onCast || fx.onOppCast || KEYS.some(k => Array.isArray(fx[k]) && fx[k].some((/** @type {any} */ e) => e && !whole.includes(str(e))))) continue;
    if (!KEYS.some(k => Array.isArray(fx[k]) && fx[k].length)) continue;
    out.push(...lostActions(l, fx, 68));
    if (/^when(?:ever)? [^.,]* and whenever /.test(l) && ['watch', 'etb', 'attack', 'dies', 'upkeep', 'endstep', 'combatDamage', 'landfall'].reduce((n, k) => n + (Array.isArray(fx[k]) && fx[k].length ? (k === 'watch' ? fx.watch.length : 1) : 0), 0) + (fx.onCast ? 1 : 0) + (fx.onOppCast ? 1 : 0) < 2) out.push('the second trigger');
    if (/^whenever you attack with (?:one or more|an?) (?!creatures?[,. ])/.test(l) && (fx.watch || []).some((/** @type {any} */ w) => w.ev === 'youAttack' && !w.what && !w.with && Object.keys(w).length <= 3)) out.push('which creatures attack');
  }
  return out;
}

/** what is wrong with a reading @param {string} t the cleaned text @param {any} card @param {any} [fx] @returns {string[]} */
export function misreads(t, card, fx = card.fx, ver = 81) {
  const { unread: _u, type: _t, ...rest } = fx;
  const j = JSON.stringify(current(rest));
  const lost = [...lostActions(t, fx, ver), ...(ver >= 68 ? lineLosses(t, card, fx) : [])];
  return [...MISREAD.filter(m => !((/** @type {any} */ (m)).since > ver) && m.test(t, fx, j, card)).map(m => m.why), ...(lost.length ? [`an action is dropped: ${[...new Set(lost)].join(', ')}`] : [])];
}
