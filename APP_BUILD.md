# BrushBlitz Game App Guide (Play Store + AdMob + PWA)

BrushBlitz ships as **both**:
1. **An Installable Web App (PWA)** at **https://brushblitz.pages.dev** (with Google AdSense).
2. **A Native Android App (`android/` via Capacitor)** with **Google AdMob** integrated (Banner, Interstitial, and Rewarded ads), ready to build into an `.apk` or signed `.aab` for **Google Play Store**.

---

## 1. Switch From AdMob Test Ads → Your Real Earning Ads
Right now the app uses **Google's official Android TEST AdMob IDs** so testing never risks an account ban.

Before publishing to Google Play Store:
1. Sign up / log in to **Google AdMob** (https://admob.google.com/) and create an Android app named **BrushBlitz** (`dev.brushblitz.app`).
2. Create 3 Ad Units in AdMob:
   - **Banner** (shown only on the Home screen, auto-hides during gameplay)
   - **Interstitial** (shown at most once every 2 completed games, never mid-round)
   - **Rewarded** (optional `🎁 Watch Ad · Unlock Cool Hat!` button on Home screen)
3. Paste your real IDs in **2 places**:
   - `android/app/src/main/AndroidManifest.xml` → `com.google.android.gms.ads.APPLICATION_ID`
   - `public/js/ads.js` → replace `BANNER_ID`, `INTERSTITIAL_ID`, `REWARDED_ID`, and set `IS_TESTING: false`
4. Verify `https://brushblitz.pages.dev/app-ads.txt` matches your AdMob publisher ID (already live with `pub-1934168841382425`!).
5. Run `npm run app:sync` to copy your updated `public/js/ads.js` into `android/`.

---

## 2. Build Your APK / Google Play Store `.aab`
### Option A — Free Cloud APK Build (No Android Studio Needed)
1. Copy `scripts/android-apk.yml` into `.github/workflows/android-apk.yml` in the GitHub web UI (or run `gh auth refresh -s workflow` and push).
2. Open **GitHub → Actions → Build BrushBlitz Android APK**.
3. Download **`BrushBlitz-Android-APK`** (`app-debug.apk`) and install it on your phone!

### Option B — Signed Play Store Release (`.aab` via Android Studio)
1. Install **Android Studio** on your PC.
2. Run:
   ```bash
   npm run app:sync
   npm run app:open
   ```
3. In Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle (`.aab`)**.
4. Create a **release keystore (`.jks`)** and **back it up safely** (required for all future Play Store updates!).

---

## 3. Google Play Console Submission Checklist
- [ ] **Developer Account:** Register at https://play.google.com/console (\$25 one-time fee).
- [ ] **Privacy Policy URL:** `https://brushblitz.pages.dev/privacy` (already live!)
- [ ] **App Ads txt Website:** `https://brushblitz.pages.dev` (`/app-ads.txt` already live!)
- [ ] **Contains Ads:** Select **Yes** in Play Console.
- [ ] **Data Safety Form:** Declare advertising ID / approximate network data used by Google Mobile Ads SDK (AdMob).
- [ ] **Content Rating & Target Audience:** Complete IARC questionnaire (note: online multiplayer chat — set appropriate age rating / avoid selecting under-13-only unless you disable chat or use child-directed AdMob settings).
- [ ] **Store Listing Graphics:** App icon (`public/icons/icon-512.png`), feature graphic (`1024×500`), phone screenshots (we can capture these anytime!).
- [ ] **Closed Testing:** New personal Play Console accounts require a 14-day closed test with 12+ opted-in testers before Production rollout.
