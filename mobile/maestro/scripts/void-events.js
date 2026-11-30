// onFlowComplete: settles the events this flow created as VOID, so they leave the Events list
// and later runs do not scroll past them.
(output.createdEvents || []).forEach(function (id) {
  output.api.request('POST', '/api/test/events/' + id + '/settle', { result: 'VOID' });
});
