# FALIZ QUOTES: GitHub changes and Expo Go

## Why Expo Go alone is not the deployed app

Expo Go opens a development bundle from a running Expo server; it is useful for preview, but a commit to the separate GitHub mirror does not copy itself into Manus source or update the installed Expo Go app. Expo documents using EAS Update with Expo Go only as a simulation; it is not a persistent, automatically updating app installation. [1] [2]

## Prepared Android EAS Update route

FALIZ QUOTES is now linked to its dedicated Expo project (`fahadmohameds-team/falizquotes`, project ID `07d02bd1-4e76-4fc4-9e82-19e69924749c`). SDK 58-compatible `expo-updates` is installed and the app config includes the EAS Update URL, `production` channel, and app-version runtime policy. The Expo Dashboard confirms an active `production` channel linked to its same-named branch. A GitHub Actions workflow publishes Android updates from GitHub `main`.

This path remains **prepared but not yet delivering to a phone**. It still needs an Expo `EXPO_TOKEN` repository secret, stable production EAS environment values for the app's API/OAuth configuration, and a new Android APK built in the Manus Dashboard and installed by the user. Expo requires a native build with `expo-updates` before a persistent installed-app update path can work. [3] [4] [5]

## What updates can and cannot change

EAS Update can deliver compatible JavaScript and bundled assets to native builds with a matching runtime version and update channel. Changes to native dependencies or native configuration need another APK build and an app-version/runtime-version update. Backend or database changes need a separate backend deployment/migration. [4] [5]

The Manus-managed repository remains canonical. The supported path for Manus source changes is to checkpoint `origin/main`, then mirror those same intended changes to the separate GitHub repository; the GitHub `main` push triggers the update workflow. A direct GitHub-only commit can publish to the installed app but does not change Manus `origin/main`, so such work must be reconciled into the canonical project before future Manus changes.

See [`EAS_UPDATE_SETUP.md`](EAS_UPDATE_SETUP.md) for the user steps still required.

## References

[1]: https://docs.expo.dev/get-started/start-developing/ "Start developing"
[2]: https://docs.expo.dev/versions/latest/sdk/updates/ "Expo Updates SDK"
[3]: https://docs.expo.dev/eas-update/github-actions/ "GitHub Action for PR previews"
[4]: https://docs.expo.dev/eas-update/getting-started/ "Get started with Expo Update"
[5]: https://docs.expo.dev/eas-update/runtime-versions/ "Runtime versions and updates"
