# FALIZ QUOTES — implementation plan

## Product and implementation

Build the mobile-first app on the initialized Expo Router / React Native / TypeScript / NativeWind starter, preserving its fixed runtime, starter auth/API adapters, and backend structure. The initial app should feel complete with quote discovery, category filtering, a daily featured quote, copy/share-friendly quote cards, and a profile/sign-in route. Use an explicitly labeled curated starter catalog; structure quote records with stable IDs, normalized content/fingerprint, category, author, and source so future imports can scale toward one million unique records without duplicating normalized quote text. Do not claim that one million entries have already been populated. Use starter database and server capabilities for durable account/profile/catalog work where supported. Keep profile information and settings behind real authenticated identity; never simulate a successful login.

The request explicitly names GitHub, Google, and email sign-in, so make provider capability boundaries visible and use real OAuth/email flows only where the starter supports them and required provider credentials/redirect setup exist. No third-party credentials were supplied. Keep the project’s native canonical Git repository Manus-managed: the Expo starter expressly does not accept a GitHub-canonical repository for native builds. Do not claim GitHub push-to-app synchronization unless a supported route can be verified.

## Project structure

- `app/`: Expo Router screens and navigation (quote feed, category/search views, profile/auth).
- `components/`: reusable quote cards, cloud/glass panels, category chips, navigation controls.
- `lib/`: quote data/helpers, clipboard, session/profile helpers, and client utilities.
- `server/` and `drizzle/`: API and durable schemas/migrations only as needed by inspected starter contracts.
- `assets/images/`: FALIZ QUOTES icon and associated native icon/splash variants.
- Root `app.config.ts`: preserve app identity and point metadata to a durable icon/logo URL.

## Design

The approved style is derived directly from the user's glassmorphism and cloud-effects direction.

- **Design movement:** Dreamlike glassmorphism with a quiet nocturnal sky.
- **Core principles:** legibility over blur; soft atmosphere; one-handed, thumb-friendly controls; calm, deliberate motion.
- **Color philosophy:** midnight indigo provides a restful canvas; mist-blue and lavender convey airy glass; warm ivory keeps quote text exceptionally readable. Ownable brand color: luminous iris `#9B8CFF`.
- **Layout paradigm:** portrait editorial feed, with one large floating daily-quote pane followed by horizontal category shelves and a vertically scrolling quote stream; bottom navigation stays reachable.
- **Signature elements:** translucent glass slabs with fine pale borders; layered cloud silhouettes/soft glows; oversized typographic opening quote mark.
- **Interaction philosophy:** one-tap copy with brief confirmation; clear selected-category state; frictionless return to the quote feed; honest auth states.
- **Animation:** slow, low-amplitude cloud drift and gentle card elevation on press; no looping movement that competes with reading; respect reduced-motion settings.
- **Typography system:** use the starter's available sans face for UI and its elegant serif alternative for quote text; large readable quote body with small, muted attribution and category metadata.
- **Brand essence:** a quiet daily pocket of words for people who collect perspective; calm, luminous, thoughtful.
- **Brand voice:** intimate, concise, gently optimistic. Examples: “A little clarity for today.” “Keep the words that stay with you.”
- **Wordmark & logo:** a custom cloud/book quotation-mark symbol paired with a small uppercase FALIZ QUOTES wordmark, composed in the interface rather than baked into the launcher art.

## Key constraints

- Keep fixed Expo SDK and ports (Metro 8081, API 3000); use platform-managed listeners.
- Preserve existing project/auth identity configuration and use only supported dependencies/APIs.
- A million quote records require a verified corpus and operational import process; the starter build should provide scalable schemas and a smaller honest seed set.
- GitHub canonical source, external OAuth credentials, and provider redirect registration are distinct requirements that may require supported integration or user-supplied configuration; do not simulate them.
