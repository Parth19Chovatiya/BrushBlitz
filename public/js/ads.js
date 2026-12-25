// Native Google AdMob manager for BrushBlitz (Capacitor Android / iOS).
// On regular web browsers this safely no-ops so Google AdSense handles web ads.
//
// BEFORE PUBLISHING TO GOOGLE PLAY STORE:
// 1. Replace the 3 test unit IDs below with your real AdMob Ad Unit IDs.
// 2. Replace the App ID inside android/app/src/main/AndroidManifest.xml.
// 3. Set IS_TESTING = false.

export const ADMOB_CONFIG = {
  IS_TESTING: true,
  BANNER_ID: 'ca-app-pub-3940256099942544/6300978111',       // Android test banner
  INTERSTITIAL_ID: 'ca-app-pub-3940256099942544/1033173712', // Android test interstitial
  REWARDED_ID: 'ca-app-pub-3940256099942544/5224354917',     // Android test rewarded
  INTERSTITIAL_EVERY_N_GAMES: 2,
};

export class AdManager {
  constructor() {
    this.isNative = Boolean(window.Capacitor?.isNativePlatform?.());
    this.plugin = this.isNative ? window.Capacitor?.Plugins?.AdMob : null;
    this.initialized = false;
    this.bannerVisible = false;
    this.gamesCompleted = 0;
    this.interstitialReady = false;
    this.rewardedReady = false;
  }

  available() {
    return Boolean(this.isNative && this.plugin);
  }

  async init() {
    if (!this.available() || this.initialized) return false;
    try {
      await this.plugin.initialize({
        initializeForTesting: ADMOB_CONFIG.IS_TESTING,
      });
      this.initialized = true;

      // Request EU/UK consent form safely if required
      try {
        const consent = await this.plugin.requestConsentInfo();
        if (consent?.isConsentFormAvailable && consent?.status === 'REQUIRED') {
          await this.plugin.showConsentForm();
        }
      } catch {}

      this.preloadInterstitial();
      this.preloadRewarded();
      return true;
    } catch (err) {
      console.warn('[AdMob] init failed:', err);
      return false;
    }
  }

  async showHomeBanner() {
    if (!this.available()) return;
    if (!this.initialized) await this.init();
    if (this.bannerVisible) return;
    try {
      await this.plugin.showBanner({
        adId: ADMOB_CONFIG.BANNER_ID,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: ADMOB_CONFIG.IS_TESTING,
      });
      this.bannerVisible = true;
      document.body.classList.add('has-native-banner');
    } catch (err) {
      console.warn('[AdMob] banner error:', err);
    }
  }

  async hideBanner() {
    if (!this.available() || !this.bannerVisible) return;
    try {
      await this.plugin.hideBanner();
      this.bannerVisible = false;
      document.body.classList.remove('has-native-banner');
    } catch {}
  }

  async preloadInterstitial() {
    if (!this.available() || !this.initialized) return;
    try {
      await this.plugin.prepareInterstitial({
        adId: ADMOB_CONFIG.INTERSTITIAL_ID,
        isTesting: ADMOB_CONFIG.IS_TESTING,
      });
      this.interstitialReady = true;
    } catch {
      this.interstitialReady = false;
    }
  }

  async maybeShowGameOverInterstitial() {
    if (!this.available() || !this.initialized) return;
    this.gamesCompleted++;
    if (this.gamesCompleted % ADMOB_CONFIG.INTERSTITIAL_EVERY_N_GAMES !== 0) {
      if (!this.interstitialReady) this.preloadInterstitial();
      return;
    }
    try {
      if (!this.interstitialReady) await this.preloadInterstitial();
      if (this.interstitialReady) {
        await this.plugin.showInterstitial();
        this.interstitialReady = false;
      }
    } catch (err) {
      console.warn('[AdMob] interstitial error:', err);
    } finally {
      this.preloadInterstitial();
    }
  }

  async preloadRewarded() {
    if (!this.available() || !this.initialized) return;
    try {
      await this.plugin.prepareRewardVideoAd({
        adId: ADMOB_CONFIG.REWARDED_ID,
        isTesting: ADMOB_CONFIG.IS_TESTING,
      });
      this.rewardedReady = true;
    } catch {
      this.rewardedReady = false;
    }
  }

  async showRewardedAd() {
    if (!this.available() || !this.initialized) return false;
    try {
      if (!this.rewardedReady) await this.preloadRewarded();
      const reward = await this.plugin.showRewardVideoAd();
      this.rewardedReady = false;
      this.preloadRewarded();
      return Boolean(reward);
    } catch (err) {
      console.warn('[AdMob] rewarded error:', err);
      this.preloadRewarded();
      return false;
    }
  }
}
