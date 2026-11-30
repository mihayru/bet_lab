/* global EVENT, OUTCOME, ODDS */
// Moves the odds of one selection through PATCH /api/test/selections/:id.
// env: EVENT (default "event"), OUTCOME (default HOME), ODDS (required).
const event = output[(typeof EVENT === 'string' && EVENT) || 'event'];
const selection = event.selections[(typeof OUTCOME === 'string' && OUTCOME) || 'HOME'];
output.api.request('PATCH', '/api/test/selections/' + selection.id, { odds: Number(ODDS) });
