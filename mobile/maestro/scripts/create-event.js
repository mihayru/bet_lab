/* global NAME, HOME, DRAW, AWAY */
// Creates an open event through POST /api/test/events and stores it in output[NAME].
// env: NAME (default "event"), HOME, DRAW, AWAY odds (default 2.10 / 3.40 / 3.20).
// The event starts in a minute, so it is at the top of the Events list (sorted by start time).
// Its id is remembered in output.createdEvents for scripts/void-events.js.
const name = (typeof NAME === 'string' && NAME) || 'event';
const odds = {
  home: Number((typeof HOME === 'string' && HOME) || 2.1),
  draw: Number((typeof DRAW === 'string' && DRAW) || 3.4),
  away: Number((typeof AWAY === 'string' && AWAY) || 3.2),
};
const event = output.api.request('POST', '/api/test/events', {
  odds: odds,
  startsAt: new Date(Date.now() + 60 * 1000).toISOString(),
});

const selections = {};
event.market.selections.forEach(function (selection) {
  selections[selection.outcome] = { id: selection.id, odds: selection.odds };
});
output[name] = { id: event.id, name: event.name, selections: selections };
output.createdEvents = (output.createdEvents || []).concat([event.id]);
