# P2 — The Black Market Dealer (Vincent, 1 Jan 2027; plan only)

> "the random loot should be sellable at a black market dealer (randomly spawns somewhere on island at certain intervals) that can also sell parts to the player and special guns"

**Nothing is built; it starts when Vincent says go.** His picture is the Boiler pressure gauge in the stash: one of the 13 valuables (tobacco, wrench roll, ship's chronometer...) that fill the
stash today and can't be sold there.

**In play.** Every few days the dealer turns up somewhere in the country and is marked on the map. March there, press Trade, sell your valuables for money, and buy gun parts or a gun that lies
in no raid. Then the dealer is gone, and comes back somewhere else with other things.

**What is there already, and is used**

| From | What |
| --- | --- |
| Claudov | the stash, its valuables with their prices, its pictures and drag and drop; every gun and part has a price too. Claudov itself never had a trader |
| Partisan | selling for money and buying (`sellGoods`, `buy`, `convoy/loot.js`), its word for money ("scrip"), weekly stock drawn from the campaign's seed (`village.js`), figures with a name plate on the map (`parties.js`) |
| LoYa | the way from the map to the stash and back (`openLoadout`) |

New is only the dealer: when and where they stand, and what they sell.

| Card | What | Size |
| --- | --- | --- |
| BM1 The dealer on the map | A figure with a name plate, "Black market", on open ground beside a road, never at a town, a post or your camp. First on day 3, stays 3 days, then away for 2, then another spot. A short message says it: "The black market dealer is near Myrtia. Gone in 3 days." The day before, the field log's rumour hints at it. Near them, the panel has one button: **Trade** | M |
| BM2 Sell | Trade opens the stash screen with the dealer on one side. Each valuable shows what they pay; click or drag to sell, and "Sell all valuables" with the sum. Money shows at the top of the stash | M |
| BM3 Buy | Six parts and two special guns a visit, one of each. Three or more parts fit the long rifle you carry at your first look; one of the six is a good part (2,000 and up). Each shows its price, and a gun can be looked at in 3D before you pay. Sold is sold: no new stock until the next visit | M |

**Why 3 days.** Measured on the island's own paths: a march between two places takes 28 hours in the middle case and 51 at most. A shorter stay would often be out of reach.
An average war lasts 15 to 25 days in simulation, so about 3 to 5 visits; a novice's is longer and sees more.

**Special guns** (changed 1 Jan by "Fewer guns in the campaign", P1): the M4A1, SAK-21 and SPAS-12, which leave raids and can then be had nowhere else, and the Barrett M82, rare in raids.
The seven guns of the range's special table are gone for good and are never sold. (This plan first said they lie in no raid; that holds for containers only, some enemies carry them today.) The PKM is not sold either: it stays a gun you take from the Occupier.

**Prices, a first guess**

| | |
| --- | --- |
| The dealer pays | the item's own price: gauge 1,300, tobacco 450, chronometer 11,000, sealed dispatch 16,000 |
| A part costs | three times its price: most about 4,500, the best drum 19,000 |
| A special gun costs | twelve times: 44,000 (SPAS-12) to 59,000, the M82 94,000 |

Measured with the built game's own tables (five maps, 200 rolls each, every container and six bodies): a raid holds 36,000 to 56,000 in valuables, 22 to 33 things. Nobody finds them all. **Assumed, not measured:** a player brings
home a third, about 15,000. At about one raid a day that is some 75,000 between two visits: one special gun, or a handful of parts. Before the prices are fixed, measure what the stand-in player really carries out.

**Rules**

1. **The dealer buys valuables only, not guns, parts or armour.** Every body drops a gun worth 3,000 to 5,000, so a few rifles would be worth more than all the valuables of a raid, and nobody would pick up a gauge again.
2. **What you buy is yours, not the band's.** It goes into the stash and counts for no promotion and no standard gun: those ask for stolen guns. Otherwise money would replace raiding.
3. **Money is only for the dealer.** Villages go on trading thing for thing.
4. The dealer takes no side and can't be attacked or robbed. Hunters can still catch you on the way.

**Two traps in today's code**

- **Each valuable exists twice.** What you carry out goes into the stash (`raid:commit`), and a copy goes on the campaign's list of things to trade with villages (`spoils.js`, `c.goods`). With a dealer the same gauge could be sold
  twice. So valuables get one home, the stash, and villages no longer take them, only equipment. That costs little: a gauge is worth 1 to a village, a rifle 30, a meal 6. The list in old saves is no longer used, for its things lie in the stash.
  The wrench roll and the radio valves also count as the band's tools and radio; the band keeps those, as it does for a gun.
- **Where the money is kept.** The stash is shared by all campaigns and is not part of a saved campaign. Money in the campaign's save would make "Go back" a cheat: buy a gun, go back, have the gun and the money. So money and
  what was bought at this visit are kept inside the stash (`efc_stash_v1`), and every sale is one write, all or nothing, as `efcStashModSave` does it. `efcStashLoad` (22) drops fields it does not know and must learn these. The `scrip` in old campaign saves is not used.

**How.** Spot, time and stock all follow from the campaign's seed and the day, so the island saves nothing new and a reload never changes them; the three fitting parts are fixed at the first look, so swapping guns brings no new ones.
Trade sends the visit along in `loya-op`, as the loadout does, and Back returns to the map.

**Fits with the other plans**

- *Guns and attachments* ([GUNS.md](GUNS.md)): raids go down to 1 or 2 parts for your gun, and the dealer is the sure, paid way to the part you miss. Dealer parts do not count towards those numbers. Retired guns and parts (ZN1, ZN7, FG1) are never sold.
  Best built after ZN2, so that prices are set on the new numbers.
- *Campaign menu* ([CAMPAIGN-SCREENS.md](CAMPAIGN-SCREENS.md)): nothing is added to the left panel; the dealer is a label on the map and a button when you are there. The red bar stays for counterattacks only. Trade uses MN1's one-step way into the stash, so MN1 goes first.
- *Save to a file* (P1, [CAMPAIGN-SCREENS.md](CAMPAIGN-SCREENS.md)): the money travels with the stash.

**Files:** new `island/loya/dealer.js` (when, where, stock number), new `src/efc/92f-efc-loya-dealer.js` (or the next free number); `island/map/parties.js`, `campaign-ui.js`, `village-services.js`, `island/shared/campaign/village.js`, `island/loya/rumours.js`, `bridge.js`;
`src/efc/22-efc-stash.js`, `50-efc-ui-hideout.js`, `92e`, the handbook (its "There is no money" goes), BRIDGE.md, `CONTROLS.md`, `LANES.md`.
**Check:** 200 seeds: always a spot that can be walked to, never at a town, post or camp, and the same after a reload. Sell and buy: money and things add up after every step, with full storage, a second open tab and "Go back"; nothing can be sold twice
or for more than it cost. A bought gun taken into a raid and home again counts for no promotion. Old saves load with all their things. The stash at all five screen sizes, by mouse and by keyboard. Village trade in the campaign simulator (`TRADE=all`) before and after.
Order: BM1, BM2, BM3; BM1 is not released alone.

**Claude's picks, for Vincent to overrule:** marked on the map rather than searched for; day 3, 3 days there, 2 away; the special guns; all prices; money called "scrip", shared by all campaigns like the stash; valuables only; villages stop taking valuables.

Order and priority of all plans: [ROADMAP.md](ROADMAP.md).
