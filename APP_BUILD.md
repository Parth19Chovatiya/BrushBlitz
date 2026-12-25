# BrushBlitz Game App Guide (Installable App + Android APK)

BrushBlitz ships as **both**:
1. **An Instant Installable App (PWA)** on Android, iPhone, Windows, and Mac straight from **https://brushblitz.pages.dev**.
2. **A Native Android App (`android/`)** built with **Capacitor**, ready to install as an `.apk` or publish to **Google Play Store**.

---

## 1. Install Directly on Phone or PC (No Store Needed)
- **Android (Chrome/Edge):** Open `https://brushblitz.pages.dev` and tap **📲 Install BrushBlitz App** (or menu → *Install app*).
- **iPhone / iPad (Safari):** Open `https://brushblitz.pages.dev`, tap **Share**, then **Add to Home Screen**.
- **Windows / Mac (Chrome/Edge):** Click the install icon in the address bar (or **Install BrushBlitz App**).

---

## 2. Download the Real Android `.apk` (Zero Setup via GitHub Actions)
Because Android Studio isn't required in the cloud, `.github/workflows/android-apk.yml` automatically builds an installable Android APK on every push to `main`:
1. Go to your GitHub repo: **https://github.com/Parth19Chovatiya/BrushBlitz/actions**
2. Open the latest **Build BrushBlitz Android APK** workflow run.
3. Under **Artifacts**, download **`BrushBlitz-Android-APK`** (unzip it to get `app-debug.apk`).
4. Send `app-debug.apk` to your Android phone and tap to install!

---

## 3. Build Locally or Publish to Google Play Store
When you install **Android Studio**:
```bash
npm run app:sync     # copies latest public/ files into android/
npm run app:open     # opens android/ in Android Studio
```
In Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle (`.aab`)** to upload to Google Play Console.

### How the Native App Connects Online
Inside Capacitor native apps (`window.Capacitor.isNativePlatform()`), BrushBlitz loads the UI instantaneously from the local bundle (`public/`) and connects live multiplayer WebSockets & room listings to `https://brushblitz.buildd.workers.dev` (with CORS enabled).
