/* No account server in LoYa (solo, no login; the engine's accounts, friends and leaderboards stay in the code with their entries hidden).
   The engine still asked /api/me on every page load, a 404 on every host. Its one API call answers "not there" at once instead, which is
   what it already made of that 404 (ACCT.state 'off', nothing required). With a server of our own again: EFC_ACCOUNTS = true. */
const EFC_ACCOUNTS = false;
if (!EFC_ACCOUNTS) acctApi = async () => ({ ok: false, status: 404, data: null }); // eslint-disable-line no-func-assign
