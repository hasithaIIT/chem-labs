# SL Science Lab

Virtual lab for Sri Lankan GCE practicals: all 38 Ordinary Level Science practicals (playable), all 45 Advanced Level chemistry practicals in the NIE handbook, and a Technology section with separate rooms for Engineering Technology and Bio Systems Technology. Students sign in with a name only, and an owner-only admin page on the backend counts how many use it.

```
app/       Web app (Vite + TypeScript). Same build runs in the browser, on PC, and inside Capacitor for iOS and Android.
backend/   Spring Boot 3 (Java 21): accounts, subscriptions, results, suggestions.
docs/      ROADMAP (lab tracker), LAB_FORMAT, DEPLOY, PAYMENTS, IMPROVEMENTS.
.github/   Workflows: web app to Pages, backend tests and Heroku deploy, Android builds.
```

## Run it

```bash
# Backend (H2 database in ./data by default)
cd backend
CHEMLAB_ADMIN_TOKEN=change-me-to-a-long-random-string mvn spring-boot:run

# App, talking to the local backend
cd app
npm install
VITE_API_BASE=http://localhost:8080 npm run dev     # leave VITE_API_BASE empty for offline demo mode
```

Tests: `cd backend && mvn test` (PayHere signing and verification, RevenueCat webhook, entitlements, suggestions, results).

## Web, Google Play and App Store

The same app ships three ways: a GitHub Pages website, an Android app (`app/android`) and an iOS app (`app/ios`), both made with Capacitor. Step-by-step setup, store signing and the pre-release checklist are in `docs/DEPLOY.md`.

```bash
cd app && npm run build && npx cap sync      # copy the web build into both native projects
npx cap open android                          # Android Studio
npx cap open ios                              # Xcode (macOS only)
```

## Configuration

All secrets come from environment variables (see `backend/src/main/resources/application.yml`): database, admin token, PayHere merchant id and secret, RevenueCat webhook auth, optional GitHub repo and token for suggestions. Nothing secret is committed.

## Subscriptions

Off in v1 (every lab free). One switch turns them on at rollout: `CHEMLAB_SUBSCRIPTIONS_ENABLED=true` on the backend. See `docs/PAYMENTS.md`.

## Status

Version 0.3.0. All 38 Ordinary Level Science practicals are playable, in English or Sinhala (English | සිංහල switch). Chemistry Practical 19 and Engineering Technology Practical 3 (finding the terminals of a transistor) are fully playable, each opening with a short briefing and links to its sources. In the Technology section, the Engineering Technology workshop and the Bio Systems Technology lab can also be explored area by area. Every practical is listed and tracked in `docs/ROADMAP.md`.
