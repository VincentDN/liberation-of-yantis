/* LoYa W13: the band's standard gun in the raid (GREATEST.md; the rule and the count are the island's, island/loya/standard.js). The save says
   what is standard: c.arms.issue = { gun: item id or null (the Mosin), guns: { kind: item id } }, or null. With it:
   - The free loadout carries that gun with its full magazine and half its reserve, instead of the Mosin.
   - An operation with an empty long rifle slot (and no gun in the slot the standard one goes in) is given one; the rest of the loadout stays
     the player's own. Without a standard gun, or with the Mosin picked on the island, it is as before.
   - Allies whose class carries a standard kind carry the band's model of it.
   Issued guns are free: true like the Mosin: nothing to lose, never banked, never counted as loot. The public slice has no band and no issue. */
function efcIssue() {
  if (EFC_SLICE) return null;
  const c = efcLoyaRead(EFC_LOYA_KEYS.campaign), I = c && c.arms && c.arms.issue;
  return I && typeof I === 'object' ? I : null;
}
/* A gun of that id to hand out, or null when the game has no such weapon */
function efcIssueItem(id) {
  const d = efcItemDef(id); if (!d || d.kind !== 'weapon') return null;
  const w = efcItemNorm({ id, n: 1 }); w.free = true; return w;
}
function efcIssueGun() { const I = efcIssue(); return I ? efcIssueItem(I.gun) : null; }

/* ---------- The free loadout ---------- */
const efcIssueFree0 = efcFreeKit;
efcFreeKit = function () {
  const w = efcIssueGun(); if (!w) return efcIssueFree0();
  const kit = efcInvNew(); kit.slots[efcItemDef(w.id).weapon.slot] = w; return kit;
};
efcProvide('raid:freeKit', () => efcFreeKit());
/* "Mosin-Nagant and 30 rounds", for the menus */
function efcFreeKitWords() {
  const it = efcInvAll(efcFreeKit())[0]; return `${efcItemDef(it.id).name} and ${it.res} rounds`;
}

/* ---------- An operation's empty rifle slot ---------- */
/* That loadout with the standard gun in it (a copy), or null when there is nothing to give */
function efcIssueInto(loadout) {
  if (!loadout || loadout.slots.primary) return null;
  const w = efcIssueGun(), slot = w && efcItemDef(w.id).weapon.slot; if (!w || loadout.slots[slot] || efcInvAll(loadout).some((it) => efcItemDef(it.id).kind === 'weapon' && efcItemDef(it.id).weapon.slot === 'primary')) return null;
  const inv = efcInvSanitize(loadout); inv.slots[slot] = w; return inv;
}
function efcIssueOp(op) { return !!op && !op.free && !op.quick; }
const efcIssueKit0 = efcRaidKit;
efcRaidKit = function (opt) {
  const st = efcStash(), free = opt === true || (opt && opt.free === true) || st.freeKit === true;
  const kit = !free && efcIssueOp(EFC_LOYA_RAID.op) && !EFC_LOYA_RAID.result ? efcIssueInto(st.loadout) : null;
  if (!kit) return efcIssueKit0(opt);
  st.loadout = efcInvNew(); efcStashFreeRaid = false; efcStashSave(); return kit; // the player's own things are at risk, as ever
};
// ('raid:kit' calls it by name, 22; not provided again here: the intro, 97d, and the camp, 98i, have their own kit on top)
/* The operator screen shows what the raid will hand over; the deploy screen warms it */
const efcIssueInv0 = efcLoyaOpInv;
efcLoyaOpInv = function () { const inv = efcIssueInv0(); return (efcIssueOp(EFC_LOYA_OP.op) && efcIssueInto(inv)) || inv; };
const efcIssueWarm0 = efcStartWarmArms;
efcStartWarmArms = function () {
  const st = efcStash(), kit = st && st.freeKit !== true && efcIssueOp(EFC_LOYA_RAID.op) ? efcIssueInto(st.loadout) : null;
  return kit ? efcCall('inv:weapons', kit) : efcIssueWarm0();
};

/* ---------- Allies ---------- */
/* The kind of gun their class carries (98), and the kinds that may stand in for it: the first that is standard. Older rifles give way to newer
   ones; a machine gun, a submachine gun or a shotgun only to its own kind; nothing stands in for a PKM, which is never standard (only convoys carry it) */
const EFC_ISSUE_KINDS = { ak74: ['ak15k', 'ak74m', 'ak74'], ak74m: ['ak15k', 'ak74m'], ak15k: ['ak15k'], rpk: ['rpk'], smg: ['smg'], shotgun: ['shotgun'], hunting: ['svd', 'mk14', 'hunting'], svd: ['svd', 'mk14'], mk14: ['mk14'] };
const efcIssueAlly0 = efcAllyGun;
efcAllyGun = function (a, k) {
  const own = efcIssueAlly0(a, k), I = efcIssue(); if (a.gun || !I || !I.guns) return own; // a gun you gave them stays theirs (W100)
  const kind = (EFC_ISSUE_KINDS[efcAllyKind(a.class)] || []).find((g) => I.guns[g]), d = kind && efcItemDef(I.guns[kind]);
  return d && d.weapon && WEAPONS[d.weapon.wkey] ? d.weapon.wkey : own;
};
