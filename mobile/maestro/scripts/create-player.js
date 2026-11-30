/* global REAL_BALANCE, BONUS */
// Creates a player through POST /api/test/players and stores it in output.player.
// env: REAL_BALANCE (default 100), BONUS = AVAILABLE | ACTIVE (default: no bonus).
const body = {
  realBalance: Number((typeof REAL_BALANCE === 'string' && REAL_BALANCE) || 100),
};
if (typeof BONUS === 'string' && BONUS) {
  body.bonus = { status: BONUS };
}
const player = output.api.request('POST', '/api/test/players', body);

output.player = {
  email: player.user.email,
  password: player.password,
  token: player.token,
  bonusId: player.bonus ? player.bonus.id : null,
};
