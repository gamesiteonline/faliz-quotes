# FALIZ QUOTES: GitHub changes and Expo Go

## What Expo Go can do

Expo Go opens the project served by a running Expo development server from a QR code and automatically reloads when the served source files change. In this project, that means changes applied to the Manus-managed source can appear in Expo Go through its Metro preview. A commit made only in the separate GitHub mirror does not copy itself into Manus source, so it does not trigger that preview refresh. [1]

Expo’s current documentation also allows an EAS Update to be opened in Expo Go for a **simulation**. It explicitly says most of the Updates API is unavailable there, and only Expo Go-compatible libraries are supported. This is suitable for manually previewing update content, not for treating Expo Go as the installed FALIZ QUOTES app that silently receives each GitHub change. [2]

## Options

1. **Stay with Expo Go.** Keep developing in the Manus project and open its current QR preview. GitHub remains a private source mirror. To preview a change from GitHub, it would first have to be brought into the Manus project; the GitHub push alone is not a deployment. This is the least setup, but not a GitHub-to-phone automatic update path. [1]

2. **Use GitHub Actions for Expo Go previews only.** A workflow can publish an EAS Update preview on a pull request; Expo documents this pattern and requires an `EXPO_TOKEN` secret for the action. The user would still open the preview in Expo Go manually, and Expo describes this as a simulation. It does not turn Expo Go into a persistent app build that automatically consumes updates. [2] [3]

3. **Install a custom Android build once, then use EAS Update.** Configure `expo-updates`, link an EAS project, set an update URL, runtime version and channel, and make a new native Android build that the user installs. GitHub Actions can then publish compatible JavaScript and asset updates to that build. Expo requires a build before the first update; runtime versions prevent updates from running against incompatible native code. Native library/configuration changes still need another build, and backend changes need a separate deployment. [4] [5]

## Recommendation for this project

If the goal is for GitHub commits to update a real Android app, option 3 is the supported route. The current project has no `expo-updates` dependency, EAS project/build configuration, or GitHub workflow, and the user currently has Expo Go only. Do not claim that GitHub updates are reaching the app until a native build is created and installed and the update channel is verified. A custom development build is Expo’s own version of Expo Go with project-specific native libraries/configuration. [6]

## References

[1]: https://docs.expo.dev/get-started/start-developing/ "Start developing"
[2]: https://docs.expo.dev/versions/latest/sdk/updates/ "Expo Updates SDK"
[3]: https://docs.expo.dev/eas-update/github-actions/ "GitHub Action for PR previews"
[4]: https://docs.expo.dev/eas-update/getting-started/ "Get started with Expo Update"
[5]: https://docs.expo.dev/eas-update/runtime-versions/ "Runtime versions and updates"
[6]: https://docs.expo.dev/develop/development-builds/introduction/ "Introduction to development builds"
