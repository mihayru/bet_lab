// Release builds on Android block plain HTTP by default. BetLab Mobile talks to a local
// backend over http://10.0.2.2:3000 (or another local address), so cleartext is allowed
// for the whole app. This is a test target, not a production app.
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (mod) => {
    const application = mod.modResults.manifest.application?.[0];
    if (application) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }
    return mod;
  });
};
