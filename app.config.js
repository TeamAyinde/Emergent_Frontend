// Reads app.json, then lets EAS Build supply google-services.json as a file secret
// (eas env:create --name GOOGLE_SERVICES_JSON --type file ...) so the file never has to be committed.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? config.android.googleServicesFile,
  },
});
