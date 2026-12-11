// Expo merges this over app.json: every build gets a version code of its own and carries what it was
// built from, so the menu can say which build the phone runs and Android sees each new APK as an
// update (two APKs with the same version code can be told apart only by their checksum).
// The android-apk workflow sets BUILD_NUMBER (its run number, which only ever rises), BUILD_SHA (the
// short commit) and BUILD_AT; without them (Expo Go, the web dev server) the version code stays 1 and
// the line reads "dev build".
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    versionCode: Number(process.env.BUILD_NUMBER) || config.android?.versionCode || 1,
  },
  extra: {
    ...config.extra,
    build: {
      sha: process.env.BUILD_SHA || 'dev',
      number: Number(process.env.BUILD_NUMBER) || 0,
      at: process.env.BUILD_AT || '',
    },
  },
});
