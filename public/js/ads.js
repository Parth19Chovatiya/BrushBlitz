// Native Google AdMob manager for BrushBlitz (Capacitor Android / iOS).
// STRICT ZERO-DISTURBANCE GUARANTEE:
// - Banner ad ONLY appears on the Home screen (never during lobby, choosing, drawing, or chat typing).
// - Interstitial pop-up ONLY appears on Game Over podium after a short beat so players see who won first.
// - Never on the first game, capped to once every 3 completed games AND at least 3 minutes apart.
// - Rewarded ad is 100% optional (user clicks "Watch Ad · Unlock Cool Hat!").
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
  INTERSTITIAL_EVERY_N_GAMES: 3,
  INTERSTITIAL_COOLDOWN_MS: 3 * 60 * 1000, // 3 minutes minimum between pop-ups
  PODIUM_DELAY_MS: 1200, // Let players celebrate the winner before any interstitial
};

export class AdManager {
  constructor() {
    this.isNative = Boolean(window.Capacitor?.isNativePlatform?.());
    this.plugin = this.isNative ? window.Capacitor?.Plugins?.AdMob : null;
    this.initialized = false;
    this.bannerVisible = false;
    this.bannerAllowed = false; // Strict guard against late async banner showing during gameplay
    this.gamesCompleted = 0;
    this.lastInterstitialAt = 0;
    this.interstitialReady = false;
    this.rewardedReady = false;
    this.pendingInterstitialTimer = null;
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

      // EU/UK GDPR consent form (UMP) safely wrapped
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
    this.bannerAllowed = true;
    if (!this.available()) return;
    if (!this.initialized) await this.init();
    // Re-check guard in case user entered a game while AdMob was initializing!
    if (!this.bannerAllowed || this.bannerVisible || document.body.classList.contains('keyboard-open')) {
      return;
    }
    try {
      await this.plugin.showBanner({
        adId: ADMOB_CONFIG.BANNER_ID,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: ADMOB_CONFIG.IS_TESTING,
      });
      if (!this.bannerAllowed) {
        await this.plugin.hideBanner().catch(() => {});
        return;
      }
      this.bannerVisible = true;
      document.body.classList.add('has-native-banner');
    } catch (err) {
      console.warn('[AdMob] banner error:', err);
    }
  }

  async hideBanner() {
    this.bannerAllowed = false;
    this.cancelPendingInterstitial();
    if (!this.available()) return;
    document.body.classList.remove('has-native-banner');
    if (!this.bannerVisible) return;
    try {
      await this.plugin.hideBanner();
      this.bannerVisible = false;
    } catch {}
  }

  cancelPendingInterstitial() {
    if (this.pendingInterstitialTimer) {
      clearTimeout(this.pendingInterstitialTimer);
      this.pendingInterstitialTimer = null;
    }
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

  // Called ONLY on Game Over podium screen — never mid-round!
  maybeShowGameOverInterstitial(isStillOnPodiumFn) {
    if (!this.available() || !this.initialized) return;
    this.gamesCompleted++;

    const now = Date.now();
    const hitFrequency =
      this.gamesCompleted >= ADMOB_CONFIG.INTERSTITIAL_EVERY_N_GAMES &&
      this.gamesCompleted % ADMOB_CONFIG.INTERSTITIAL_EVERY_N_GAMES === 0;
    const cooledDown = now - this.lastInterstitialAt >= ADMOB_CONFIG.INTERSTITIAL_COOLDOWN_MS;

    if (!hitFrequency || !cooledDown) {
      if (!this.interstitialReady) this.preloadInterstitial();
      return;
    }

    this.cancelPendingInterstitial();
    this.pendingInterstitialTimer = setTimeout(async () => {
      this.pendingInterstitialTimer = null;
      // Double-check the player is STILL on the podium (didn't jump into a new match!)
      if (isStillOnPodiumFn && !isStillOnPodiumFn()) return;
      try {
        if (!this.interstitialReady) await this.preloadInterstitial();
        if (this.interstitialReady && (!isStillOnPodiumFn || isStillOnPodiumFn())) {
          await this.plugin.showInterstitial();
          this.interstitialReady = false;
          this.lastInterstitialAt = Date.now();
        }
      } catch (err) {
        console.warn('[AdMob] interstitial error:', err);
      } finally {
        this.preloadInterstitial();
      }
    }, ADMOB_CONFIG.PODIUM_DELAY_MS);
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
