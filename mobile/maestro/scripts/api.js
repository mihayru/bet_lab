/* global API_URL */
// Shared helper for the test API (http://localhost:3000/api/test/*).
// Maestro runs each script on its own, so this file is loaded with runScript before the others
// and leaves its functions on `output.api`.
// The scripts run on the host machine, so the API is always reached as localhost,
// also when the app on the Android emulator calls 10.0.2.2.
const baseUrl = (typeof API_URL === 'string' && API_URL) || 'http://localhost:3000';

function request(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }
  const response = http.request(baseUrl + path, {
    method: method,
    headers: headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(method + ' ' + path + ' failed: ' + response.status + ' ' + response.body);
  }
  return json(response.body).data;
}

output.api = { request: request };
