# Deploying SL Science Lab

One codebase, three places students can get it:

| Where | What students use | Built by |
|---|---|---|
| Web (phones and PCs) | GitHub Pages site | `.github/workflows/web.yml` on every push to `main` |
| Google Play | Android app | `.github/workflows/android.yml` on a `v*` tag (signed `.aab`) |
| App Store | iPhone and iPad app | Xcode on a Mac (see below) |

The backend runs on Heroku (`.github/workflows/backend.yml` tests every change and deploys `main`).

The store apps carry the app's files inside them, so labs open without internet. They only call the backend to save results and send suggestions.

## 1. GitHub repository

1. Create a repository and push this folder. GitHub Pro from the Student Developer Pack lets a private repository use Pages.
2. Settings → Pages → Source: **GitHub Actions**.
3. Settings → Secrets and variables → Actions → Variables: `API_BASE` = your backend URL (after step 2), `HEROKU_APP` = the Heroku app name.

## 2. Backend on Heroku (Student Developer Pack credit)

```bash
heroku create chem-lab-api                       # pick your own name
heroku addons:create heroku-postgresql:essential-0 -a chem-lab-api   # or the smallest plan your credit covers
heroku config:set -a chem-lab-api \
  CHEMLAB_SUBSCRIPTIONS_ENABLED=false \
  CHEMLAB_ADMIN_TOKEN="$(openssl rand -hex 32)" \
  CHEMLAB_ALLOWED_ORIGINS="https://<your-github-user>.github.io,capacitor://localhost,https://localhost"
```

- The Java buildpack reads `backend/system.properties` (Java 21) and `backend/Procfile`.
- The Postgres add-on's connection details reach Spring Boot automatically (`SPRING_DATASOURCE_*`).
- Add the `HEROKU_API_KEY` secret in GitHub (`heroku authorizations:create`). Every push to `main` that changes `backend/` then tests and deploys it.
- Manual deploy, if you prefer: `git subtree push --prefix backend https://git.heroku.com/chem-lab-api.git main`.
- Optional: `CHEMLAB_GITHUB_REPO` and `CHEMLAB_GITHUB_TOKEN` to copy student suggestions into GitHub Issues.

Eco dynos sleep when idle, so the first request after a quiet period takes a few seconds. Labs are unaffected because they run in the app.

## 3. Web app

Push to `main`. The site appears at `https://<user>.github.io/<repo>/`. A custom domain (the Student Developer Pack includes one) can be set in Settings → Pages.

## 4. Google Play

1. Create a Google Play developer account and an app with package name `lk.chemlab.app` (change `appId` in `app/capacitor.config.json` and `android/app/build.gradle` first if you want a different one; it can never change after the first upload).
2. Make an upload key once, on your machine:
   ```bash
   keytool -genkeypair -v -keystore upload.jks -alias chemlab -keyalg RSA -keysize 2048 -validity 10000
   base64 -w0 upload.jks   # paste into the ANDROID_KEYSTORE_BASE64 secret
   ```
   Add secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Keep `upload.jks` backed up somewhere safe and out of git.
3. Tag a release: `git tag v0.2.0 && git push --tags`. Download the `.aab` from the workflow run and upload it to an internal testing track first, then production.
4. Pull requests also build a debug APK you can install on a phone to test.

## 5. App Store

iOS apps can only be built and signed on macOS.

1. Apple Developer Program membership; create the app in App Store Connect with bundle id `lk.chemlab.app`.
2. On a Mac: `cd app && npm ci && VITE_API_BASE=<backend URL> npm run build && npx cap sync ios && npx cap open ios`.
3. In Xcode: select your team under Signing & Capabilities, set the version and build number, Product → Archive, then Distribute App → App Store Connect. Test with TestFlight before release.

No Mac: a GitHub Actions macOS runner with fastlane, or a hosted mobile CI such as Codemagic, can build and upload instead. That needs your Apple certificates and an App Store Connect API key as secrets.

## Before the first store release

- **Privacy policy** at a public URL, linked in both stores and in the app. Say what is stored: an anonymous device id, lab results, and suggestions (with an email only if the student gives one).
- **Google Play data safety form** and **App Store privacy labels** matching that policy.
- **Age rating and audience.** Most users are teenagers. If you target children under 13, Google's Families policy and Apple's Kids category rules apply; decide this before submitting.
- **Store listing:** screenshots from phones and tablets, a short and full description, and the app icon (generated in `app/assets`, regenerate with `npx @capacitor/assets generate --ios --android`).
- **Review notes:** say every lab is free in this version and there is no login, so reviewers can test everything.
- Bump the version for each release: tag name for Android, `MARKETING_VERSION` and build number in Xcode for iOS.

## User counter

Students sign in with a name only. The count of users is on the admin page served by the backend, not the student app: `https://<your-backend>/admin.html`. Enter `CHEMLAB_ADMIN_TOKEN` to see it. Students never see a link to it, and the numbers are only returned with the token. It needs the backend to be deployed and the web app built with `API_BASE`; without them the app works offline and there is nothing to count. Make sure `CHEMLAB_ALLOWED_ORIGINS` includes the GitHub Pages address, or the browser will block the sign-in call.

Until the backend is live, sign-in names also go to the owner's Google Form "Chem Lab sign-ins" (see `signInForm` in `app/src/config.ts`). Responses are in the form's Responses tab. Switch it off once the backend counts users.
