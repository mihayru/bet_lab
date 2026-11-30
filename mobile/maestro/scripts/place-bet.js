/* global EVENT, OUTCOME, STAKE */
// Places a single bet for output.player through POST /api/bets and stores it in output.bet.
// env: EVENT (name of an event in output, default "event"), OUTCOME (default HOME), STAKE (default 10).
const event = output[(typeof EVENT === 'string' && EVENT) || 'event'];
const selection = event.selections[(typeof OUTCOME === 'string' && OUTCOME) || 'HOME'];
const bet = output.api.request(
  'POST',
  '/api/bets',
  {
    type: 'SINGLE',
    stake: Number((typeof STAKE === 'string' && STAKE) || 10),
    selections: [{ selectionId: selection.id, odds: selection.odds }],
  },
  output.player.token,
);
output.bet = { id: bet.id };
