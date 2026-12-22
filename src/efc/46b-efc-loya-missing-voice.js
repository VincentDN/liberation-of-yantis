/* The song with a voice missing (docs/loya/YANTIS.md hook 14; Vincent's yes 22 Dec 2026): after a fighter dies in a raid (in a campaign operation: for
   good, W14; elsewhere: when you are killed), the radios play
   the anthem and the lament without the one who sang them. The anthem's verses go by with nobody singing and the choir still answers; the
   lament is left to the guitar, the reed and the cello. It lasts until EFC_MISSING.raids more raids are over, then the voice is back. The
   game never says so in words. The takes run exactly as long as the full ones, so a song handed from the menu to the range and on to the
   island keeps its place. The lament on the death screen itself keeps its voice (EFC_MUSIC.deathAnthem). */
const EFC_MISSING = {
  key: 'loya-missing-voice', // raids left, in this page's own storage
  raids: 3,
  takes: { yantis: 'radio-yantis-missing', lailo: 'radio-lailo-missing' }, // one for every take of the song
  first: 'radio-yantis-a', // the song the menu, or the island, comes back to right after the fall
};
const EFCMV = { fell: false, recovering: false, was: null }; // was: raids left before this end was counted
function efcMissingLeft() {
  try { return clamp(parseInt(localStorage.getItem(EFC_MISSING.key) || '0', 10) || 0, 0, EFC_MISSING.raids); } catch (e) { return 0; }
}
function efcMissingSet(n) { try { localStorage.setItem(EFC_MISSING.key, String(n)); } catch (e) { /* storage unavailable: the songs stay whole */ } }
/* The address a radio plays for a song: the take with a voice missing while a fallen fighter is remembered */
function efcSongUrl(id) {
  const m = /^radio-(yantis|lailo)-/.exec(id || '');
  return (m && efcMissingLeft() > 0 && efcMusicUrl(EFC_MISSING.takes[m[1]])) || efcMusicUrl(id);
}
/* What the island plays when the band comes home without its singer (efcLoyaCarryMusic, 90); once per fall, null otherwise */
function efcMissingCarry() {
  if (!EFCMV.fell) return null;
  EFCMV.fell = false;
  const url = efcSongUrl(EFC_MISSING.first);
  return url ? { id: EFC_MISSING.first, url, at: 0, t: Date.now(), vol: Settings.music } : null;
}
efcOn('raid:begin', () => { EFCMV.fell = false; EFCMV.recovering = false; EFCMV.was = null; });
efcOn('raid:recover', () => {
  if (EFCMV.was === null) { EFCMV.recovering = true; return; } // the same raid goes on: its end does not count as one more raid
  efcMissingSet(EFCMV.was); EFCMV.fell = false; EFCMV.was = null; // an operation: who died is worked out again at its real end
});
efcOn('raid:over', (S) => {
  if (!S || (typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active)) return;
  const lost = efcCall('loss:any', S); // an operation of the campaign: only somebody who died for good takes their voice along (W14, 98h-efc-loya-loss.js)
  EFCMV.was = typeof lost === 'boolean' ? efcMissingLeft() : null;
  if (typeof lost === 'boolean' ? lost : S.result === 'dead') {
    efcMissingSet(EFC_MISSING.raids); EFCMV.fell = true;
    // the radio mix comes back on a song that has the voice missing, not on a guitar piece
    if (Settings.menuTrack === 'radio-yantis-a' && !efcSongIsSung(efcMenuTrack())) {
      efcBradioVisit = EFC_MISSING.first;
      try { sessionStorage.setItem('efcRadioSong', EFC_MISSING.first); } catch (e) { /* storage unavailable */ }
    }
  } else if (!EFCMV.recovering && efcMissingLeft() > 0) efcMissingSet(efcMissingLeft() - 1);
  efcMenuTrackChange();
});
