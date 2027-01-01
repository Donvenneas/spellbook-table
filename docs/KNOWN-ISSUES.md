# Known issues

Version 1.141.0. No Critical or High issue is known.

## Rules and cards

- Every card in the database was audited (35,895). Of the 33,443 legal in some format, 30,536 (91.3%) are read in full; 1,209 have a sentence the game does
  not play, 217 miss a printed limit, 490 play a part wrong, and the text of 991 is not in the game. Of the 3,500 most-played Commander
  cards 3,487 are read in full. `CARD-AUDIT.md` has the groups; `audit/cards/card-audit.csv` has every card. The deck viewer marks the
  cards it can't fully play.
- "Read in full" is not proof of every detail: in the last check against the printed text, about 14 of 335 newly read cards still differed
  somewhere (repaired since); expect about one in ten. In 1.134.0 the first half of about 700 newly read cards was read against the printed text line by line, the rest only looked over.
- Some cards with code of their own (Guff Rewrites History, Demonic Junker, Baldin and others in `single71.js`) choose their targets as they
  resolve, not as they go on the stack, so an answer comes before the choice is known.
- Lonis and Gix pay the first Clue or card as a cost and ask for more as the ability resolves. Trinisphere leaves spells with {X} as they are.
- Turns played for another player (Mindslaver, Emrakul, the Promised End): a person at this screen makes the choices of that turn; when an AI pilot or a friend on another computer
  controls it, the AI plays it. That AI keeps lands in hand, aims removal at the player's own creatures and attacks the other opponents; it does not look for clever ways to do harm.
- Ward is always paid when it can be, with what is worth least, without asking. The five Heralds of Alara and Jhoira of the Ghitu pay their cards as the ability resolves.
- An Aura that enchants a player and arrives without being cast goes to the opponent with the most life (a Curse) or to its controller; nobody is asked.
- "Becomes the color or colors of your choice" offers one color. Prototype Portal, Soul Foundry, Wall of Roots and Interplanar Beacon use the stack where the printed ability is a mana ability or has {X} in its cost.
- Votes and piles: an AI pilot votes by simple rules of thumb (its own hand, graveyard and creatures), it does not weigh what the others will do.
- Tornado, Lurking Evil, Painbringer, Voodoo Doll, Infernal Harvest, Vicious Betrayal, Keldon Battlewagon, Taste of Paradise, Essence Bottle and Martyr of Bones pay a part of their cost as they resolve.
- While damage can't be prevented, cards that deal it to something else instead (Harm's Way, Reverberation) do nothing either.
- The AI never casts Cocoon.
- With about 90 attackers or more, the AI can need a minute and more to plan its attack.
- Minion of the Wastes, Sutured Ghoul, Lavabrink Venturer, Devouring Hellion and their kin ask for their choice only when they are cast; put onto the battlefield by another card, they enter without it.
- Murderous Betrayal, Molten Hydra and Sword of the Ages pay a part of their cost as the ability resolves.
- Some costs of the 1.139.0 cards are paid as the ability resolves (Ensign Harry Kim, Rasputin, Torture Chamber, Martyr of Frost, Abandon Hope), and "as you cast this spell" is checked as it resolves (Flame Discharge, Lethal Exploit, Steer Clear).
- Some costs of the 1.138.0 cards are paid as the spell or ability resolves, not as it is cast (Devouring Greed, Soulblast, Nahiri's Wrath, Corpse Cobble, Ooze Flux, Geistflame Reservoir, Tomb of Urami, Krumar Initiate).
- Acolyte's Reward sends the prevented damage to an opponent by itself; Tomorrow, Azami's Familiar takes the best of the three cards itself. A person is not asked.
- Immortal Coil exiles the least valuable cards by itself; a person is not asked which. Auditore Ambush always searches for its caster.
- Mr. House rolls one die, without the extra dice for mana from Treasures.
- The AI never pays an optional cost of any size ("you may exile any number of blue cards from your hand"); a person is asked.
- Planes, schemes and vanguards are the weakest group: about a quarter of them play in full (the game offers only cards it can read).
- A card brought back from a graveyard is chosen as the spell resolves, not as it is cast.
- Whole mechanics that are missing: `UNSUPPORTED_MECHANICS.md`.

## Playing

- Boards of more than about 5,000 tokens take seconds for each event. Hundreds of triggers on such a board (Scute Swarm late in a game) can take minutes.
- The AI plays combos, combat and removal; it does not bluff or make deals in words.
- With the flat table (3D off) the newer animations are not shown.
- The limit on flashes was measured on five scenes (a storm of fifty spells, two board wipes, a fight, a combo), not on every effect. It is
  not a medical promise: use Flashes: Reduced or Fewer animations if flashes can harm you.

## Online

- The game runs in the host's browser: when the host closes it, the table waits. A friend can rejoin with the same link.
- There are no accounts and no matchmaking server. Who has a seat's link has the seat.
- `server.ps1` (start.bat) answers friends slower than the .exe: 35 ms instead of 5.
- A hidden host page (minimised, or behind another tab) keeps the game going, but a browser that puts unused tabs to sleep to save memory or
  battery can still stop it. Keep the host's page out of that setting.

## Never tried

A phone or tablet in hand, a screen reader, a real Mac or Linux PC, Safari, integrated graphics, two PCs over a real internet connection.
Microsoft Edge is not used in this project, so it is untested.

## Package

- The .exe is not signed, so Windows asks once.
- If port 8777 is taken, the game uses the next one, and the browser then keeps separate saves. Restore the newest automatic backup, or free the
  port and start again.
