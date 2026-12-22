/* The song with a voice missing (docs/loya/YANTIS.md hook 14; Vincent's yes 22 Dec 2026): after a fighter dies in a raid (in a campaign operation: for
   good, W14; elsewhere: when you are killed), the radios play
   the anthem and the lament without the one who sang them. The anthem's verses go by with nobody singing and the choir still answers; the
   lament is left to the guitar, the reed and the cello. It lasts until EFC_MISSING.raids more raids are over, then the voice is back. The
   game never says so in words. The anthem that opens the main menu is always the whole one (Vincent, 22 Dec 2026: "as it did before").
   The takes run exactly as long as the full ones, so a song handed from the menu to the range and on to the island keeps its place. The lament on the death screen itself keeps its voice (EFC_MUSIC.deathAnthem). */
const EFC_MISSING = {
  key: 'loya-missing-voice', // raids left; the island reads it too (music.js)
  raids: 3,
  takes: EFC_TUNES.VOICELESS, // one for every take of the song
};
const EFCMV = { recovering: false, was: null }; // was: raids left before this end was counted
function efcMissingLeft() {
  try { return clamp(parseInt(localStorage.getItem(EFC_MISSING.key) || '0', 10) || 0, 0, EFC_MISSING.raids); } catch (e) { return 0; }
}
function efcMissingSet(n) { try { localStorage.setItem(EFC_MISSING.key, String(n)); } catch (e) { /* storage unavailable: the songs stay whole */ } }
/* The address a radio plays for a song: the take with a voice missing while a fallen fighter is remembered */
function efcSongUrl(id) {
  if (id && id === EFC_BRADIO.whole) return efcMusicUrl(id); // the main menu's opening song
  const take = EFC_TUNES.voicelessOf(id);
  return (take && efcMissingLeft() > 0 && efcMusicUrl(take)) || efcMusicUrl(id);
}
efcOn('raid:begin', () => { EFCMV.recovering = false; EFCMV.was = null; });
efcOn('raid:recover', () => {
  if (EFCMV.was === null) { EFCMV.recovering = true; return; } // the same raid goes on: its end does not count as one more raid
  efcMissingSet(EFCMV.was); EFCMV.was = null; // an operation: who died is worked out again at its real end
});
efcOn('raid:over', (S) => {
  if (!S || (typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active)) return;
  const lost = efcCall('loss:any', S); // an operation of the campaign: only somebody who died for good takes their voice along (W14, 98h-efc-loya-loss.js)
  EFCMV.was = typeof lost === 'boolean' ? efcMissingLeft() : null;
  EFC_BRADIO.whole = '';
  if (typeof lost === 'boolean' ? lost : S.result === 'dead') efcMissingSet(EFC_MISSING.raids);
  else if (!EFCMV.recovering && efcMissingLeft() > 0) efcMissingSet(efcMissingLeft() - 1);
  efcMenuTrackChange();
});
