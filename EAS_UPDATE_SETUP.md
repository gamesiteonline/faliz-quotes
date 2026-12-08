# FALIZ QUOTES — Android EAS Update handoff

## What is configured

The project is linked to a dedicated Expo project under `fahadmohameds-team` (EAS project ID `07d02bd1-4e76-4fc4-9e82-19e69924749c`). SDK 58-compatible `expo-updates` is installed. The app configuration uses runtime version `appVersion`, the `production` channel, and checks for updates on launch. Expo's dashboard now shows an active `production` channel linked to the `production` branch. The GitHub Actions workflow publishes Android updates from GitHub `main` and can also be started manually. It uses the EAS `production` environment when bundling, not a Sandbox Preview URL.

The `apk` EAS build profile now creates an internal Android APK on the `production` update channel. The `production` profile remains an Android App Bundle. This only configures the build; no APK has been generated. Firebase's refreshed `google-services.json` now contains Android and web OAuth clients for the selected package. Before building, confirm the Android OAuth client's registered SHA-1 matches the EAS signing key; the fresh APK must then be installed and Google sign-in tested on-device.

No Expo token is stored in this repository or in the app's public configuration.

## Required before the workflow can publish a usable update

1. Create an Expo personal access token from [Expo access tokens](https://expo.dev/settings/access-tokens). Limit it to the `fahadmohameds-team` account and grant only the role needed to publish updates. Treat the token like a password.
2. Add it directly in the private GitHub repository at **Settings → Secrets and variables → Actions → New repository secret**, with the exact name `EXPO_TOKEN`. Do not commit it or paste it into chat.
3. Configure the Expo project's **production** environment with the public runtime values needed by `app.config.ts`: `EXPO_PUBLIC_API_BASE_URL` (a stable production API URL, not a temporary Manus Preview address), `EXPO_PUBLIC_OAUTH_PORTAL_URL`, `EXPO_PUBLIC_OAUTH_SERVER_URL`, and `EXPO_PUBLIC_APP_ID`. These values are bundled into the app's JavaScript and must match the production backend/auth setup. Do not publish an update until the backend URL is stable and these values are present.
4. In the Manus Dashboard, build an **Android APK (Personal Use)** and install it on the phone. The installed custom native binary must include `expo-updates`, the production update URL/channel, and the matching runtime version. Expo Go does not act as the installed FALIZ QUOTES app for persistent EAS Updates.

After those prerequisites are met, a push to GitHub `main` triggers an Android update publish. The first delivered update should be verified by force-closing and reopening the installed APK; the new bundle can be downloaded on launch and may become active on the next launch, depending on download timing.

## Canonical source and update limits

The Manus-managed `origin/main` remains canonical and GitHub is a separate private mirror. The intended source-change route is: checkpoint to Manus `origin/main`, then mirror the same intended source to GitHub `main`, which triggers the workflow. A direct GitHub-only commit can publish to the installed app but does not update Manus `origin/main`; reconcile such changes into the canonical project before future Manus work.

EAS Update delivers compatible JavaScript and bundled assets only. Native dependency/configuration changes require another APK build and an app-version/runtime-version update. Backend or database changes need their separate deployment/migration path; this workflow does not deploy them.

## References

- [Expo Update setup](https://docs.expo.dev/eas-update/getting-started/)
- [Expo SDK 58 Updates reference](https://docs.expo.dev/versions/v58.0.0/sdk/updates/)
- [Expo GitHub Actions guidance](https://docs.expo.dev/eas-update/github-actions/)
- [Expo runtime version compatibility](https://docs.expo.dev/eas-update/runtime-versions/)
