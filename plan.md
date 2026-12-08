# FALIZ QUOTES — implementation plan

## Product and implementation

Build the mobile-first app on the initialized Expo Router / React Native / TypeScript / NativeWind starter, preserving its fixed runtime and backend structure. The app includes quote discovery, category filtering, a daily featured quote, copy/share actions, and profile/sign-in management. Keep the local quote catalog explicitly labeled as a curated starter set and preserve stable IDs, normalized fingerprints, category, author, and source metadata so a verified corpus can scale toward one million unique records.

Use Firebase Authentication for Google and email/password sign-in, and Firebase JS SDK 12+ for Auth and Cloud Firestore. Use AsyncStorage-backed auth persistence. Native Google Sign-In is provided by the Expo-compatible Google Sign-In library and requires a native Android build. User profiles live in `users/{uid}`. Unique usernames are lower-case normalized claim documents in `usernames/{username}`; a transactional claim operation and Firestore rules enforce uniqueness. Quote submissions are stored in Firestore as pending records. Approved quotes may be read publicly; submitters may read their own pending records. Only the authenticated, verified account `12345678demox@gmail.com` may approve or reject submissions. Hide the moderation controls from every other account, while enforcing the same restriction in Firestore Security Rules.

Do not treat UI visibility as authorization. Rules must validate owner IDs, immutable submission content, allowed moderation state transitions, normalized username claims, and the approver email. Do not create a Firestore Admin SDK key in the client. Keep the existing Express/tRPC API for its current backend duties; Firebase is the source of truth for Firebase Auth, profile records, username claims, and quote submissions.

The user's approved Android package is `com.gamesiteonline.falizquotes`. This differs from the current generated package, so it creates a new Android app identity and requires a new APK; the old package will not receive updates from the new app. Preserve the existing iOS bundle ID and deep-link scheme. The supplied Firebase Android config matches the new package but has no OAuth clients, so Google sign-in requires the correct signing SHA-1 and regenerated OAuth config. The Firebase project already has Google and Email/Password providers enabled and a default Firestore database in `nam5`.

Keep the Manus-managed repository canonical and GitHub as its separate mirror. Do not claim GitHub-to-app synchronization beyond the configured EAS Update path. OTA updates apply only to compatible JavaScript/assets; native dependency or app-identity changes require a new Android build.

## Project structure

- `app/`: Expo Router screens for quote discovery, profile, sign-in, quote submission, and admin moderation.
- `components/`: reusable quote cards, cloud/glass panels, category chips, and navigation controls.
- `lib/`: quote data, Firebase initialization, Auth operations, Firestore profile/username/submission helpers, clipboard, and client utilities.
- `firestore.rules`: server-enforced access controls for user profiles, unique usernames, and quote moderation.
- `server/` and `drizzle/`: existing API and database responsibilities; do not duplicate Firebase authorization here.
- `assets/images/`: FALIZ QUOTES icon and associated native icon/splash variants.
- Root `app.config.ts`: preserve the iOS bundle ID and scheme; set the Android package to the user-approved Firebase package and configure the Google Sign-In plugin only when the matching config is available.

## Design

The approved style is derived directly from the user's glassmorphism and cloud-effects direction.

- **Design movement:** Dreamlike glassmorphism with a quiet nocturnal sky.
- **Core principles:** legibility over blur; soft atmosphere; one-handed, thumb-friendly controls; calm, deliberate motion.
- **Color philosophy:** midnight indigo provides a restful canvas; mist-blue and lavender convey airy glass; warm ivory keeps quote text exceptionally readable. Ownable brand color: luminous iris `#9B8CFF`.
- **Layout paradigm:** portrait editorial feed, with one large floating daily-quote pane followed by horizontal category shelves and a vertically scrolling quote stream; bottom navigation stays reachable.
- **Signature elements:** translucent glass slabs with fine pale borders; layered cloud silhouettes/soft glows; oversized typographic opening quote mark.
- **Interaction philosophy:** one-tap copy with brief confirmation; clear selected-category state; frictionless return to the quote feed; honest authentication and moderation states.
- **Animation:** slow, low-amplitude cloud drift and gentle card elevation on press; no looping movement that competes with reading; respect reduced-motion settings.
- **Typography system:** use the starter's available sans face for UI and its elegant serif alternative for quote text; large readable quote body with small, muted attribution and category metadata.
- **Brand essence:** a quiet daily pocket of words for people who collect perspective; calm, luminous, thoughtful.
- **Brand voice:** intimate, concise, gently optimistic. Examples: “A little clarity for today.” “Keep the words that stay with you.”
- **Wordmark & logo:** a custom cloud/book quotation-mark symbol paired with a small uppercase FALIZ QUOTES wordmark, composed in the interface rather than baked into the launcher art.

## Key constraints

- Keep fixed Expo SDK and ports (Metro 8081, API 3000); use platform-managed listeners.
- Use public Firebase configuration only in the mobile bundle. Never include server credentials or Admin SDK secrets in the app. Expo supports Firebase JS SDK 12+ for Auth and Firestore, with AsyncStorage-backed React Native persistence ([Firebase guide](https://docs.expo.dev/guides/using-firebase/), [Auth persistence guide](https://expo.fyi/firebase-js-auth-setup)).
- Use `react-native-nitro-google-signin` for native Google sign-in. It requires a custom native build, matching `google-services.json`, and Android SHA-1 registration; the refreshed config contains a web OAuth client but still lacks the package/SHA-1 Android OAuth client ([Expo Google authentication](https://docs.expo.dev/guides/google-authentication/), [Nitro Expo setup](https://react-native-nitro-google-sign-in.github.io/docs/setup/expo)).
- Firestore rules must enforce ownership, data validation, and moderator authorization; use atomic `getAfter()` checks for username claims and rules-compatible query filters ([Firestore rule conditions](https://firebase.google.com/docs/firestore/security/rules-conditions)).
- A million quote records require a verified corpus and operational import process; the starter build should provide scalable schemas and a smaller honest seed set.
- Preserve the separate Manus canonical repository and GitHub mirror; do not overwrite the approved Expo secret or use a broader token than authorized.
