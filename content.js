(function () {
  "use strict";

  const DEFAULTS = {
    enabled: true,
    autoplay: true,
    speed2x: true,
    quality240p: true,
    autoNext: true,
  };

  let settings = { ...DEFAULTS };

  // Track video element and src to handle React SPA reuse
  let lastVideo = null;
  let lastSrc = "";
  let endedHandler = null;
  let playingHandler = null;
  let intervalId = null;

  // ─── Core automation functions ───────────────────────────────────────────────

  function forceAutoplay() {
    if (!settings.autoplay) return;
    const bigPlayBtn = document.querySelector(".vjs-big-play-button");
    const video = document.querySelector("video");

    if (bigPlayBtn && getComputedStyle(bigPlayBtn).display !== "none") {
      bigPlayBtn.click();
    } else if (video && video.paused) {
      video.play().catch((err) => {
        console.log("[GFG Auto-Watch] Browser blocked autoplay.", err);
      });
    }
  }

  function setSpeedAndQuality() {
    if (settings.speed2x) {
      document
        .querySelectorAll(".vjs-playback-rate .vjs-menu-item")
        .forEach((option) => {
          if (
            option.textContent.includes("2x") &&
            !option.classList.contains("vjs-selected")
          ) {
            option.click();
          }
        });
      const video = document.querySelector("video");
      if (video && video.playbackRate !== 2.0) video.playbackRate = 2.0;
    }

    if (settings.quality240p) {
      document
        .querySelectorAll(".vjs-quality-selector .vjs-menu-item")
        .forEach((option) => {
          if (
            option.textContent.includes("240p") &&
            !option.classList.contains("vjs-selected")
          ) {
            option.click();
          }
        });
    }
  }

  function clickNextButton() {
    if (!settings.autoNext) return;

    // Primary: click the "Next >>" track button
    for (const btn of document.querySelectorAll(".track_btns__nMf_g")) {
      if (btn.textContent.includes("Next")) {
        btn.click();
        return;
      }
    }

    // Fallback: advance via sidebar list
    const allLinks = Array.from(
      document.querySelectorAll("a.sidebar_item__khyNp"),
    );
    const active = document.querySelector("a.sidebar_item__khyNp.active");
    if (active && allLinks.length > 0) {
      const idx = allLinks.indexOf(active);
      if (idx !== -1 && idx < allLinks.length - 1) {
        allLinks[idx + 1].click();
      }
    }
  }

  // ─── Video lifecycle ─────────────────────────────────────────────────────────

  function initializeVideo() {
    if (!settings.enabled) return;

    const video = document.querySelector("video");
    if (!video) return;

    const currentSrc = video.src;
    // Same element, same src → already set up
    if (video === lastVideo && currentSrc === lastSrc) return;

    // Same element, new src (React reuse) → remove stale listeners
    if (video === lastVideo) {
      if (endedHandler) video.removeEventListener("ended", endedHandler);
      if (playingHandler) video.removeEventListener("playing", playingHandler);
    }

    lastVideo = video;
    lastSrc = currentSrc;

    setTimeout(forceAutoplay, 500);

    playingHandler = () => setTimeout(setSpeedAndQuality, 500);
    video.addEventListener("playing", playingHandler);

    if (video.readyState >= 3) setTimeout(setSpeedAndQuality, 500);

    endedHandler = () => clickNextButton();
    video.addEventListener("ended", endedHandler);
  }

  // ─── Polling control ─────────────────────────────────────────────────────────

  function startPolling() {
    if (intervalId) return;
    intervalId = setInterval(initializeVideo, 2000);
  }

  function stopPolling() {
    clearInterval(intervalId);
    intervalId = null;
  }

  // ─── Initialise from storage ─────────────────────────────────────────────────

  chrome.storage.local.get(DEFAULTS, (stored) => {
    settings = stored;
    if (settings.enabled) startPolling();
  });

  // React to popup toggle changes in real time (no page reload needed)
  chrome.storage.onChanged.addListener((changes) => {
    for (const [key, { newValue }] of Object.entries(changes)) {
      settings[key] = newValue;
    }
    if (!settings.enabled) {
      stopPolling();
    } else {
      startPolling();
      // Re-apply speed/quality immediately when re-enabled mid-video
      setSpeedAndQuality();
    }
  });
})();
