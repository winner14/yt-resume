const SAVE_INTERVAL_MS = 5000; // save timestamp every 5s
const COUNTDOWN_SECONDS = 8; // seconds before auto-resume
const MIN_WATCH_SECONDS = 10; // don't save if watched < 10s
const MIN_REMAINING_SECONDS = 15; // don't offer resume if < 15s left (near end)
const STORAGE_EXPIRY_DAYS = 60; // forget videos after 60 days

let currentVideoId = null;
let saveTimer = null;
let overlayEl = null;
let countdownTimer = null;

// MARK: - Utilities ────────────────────────────────────────────────────────────

function getVideoId() {
  const params = new URLSearchParams(window.location.search);
  return params.get("v") || null;
}

function formatTime(seconds) {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0)
    return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function getVideo() {
  return (
    document.querySelector("video.html5-main-video") ||
    document.querySelector("video")
  );
}

function getVideoTitle() {
  const el =
    document.querySelector("h1.ytd-watch-metadata yt-formatted-string") ||
    document.querySelector("h1.title.ytd-video-primary-info-renderer") ||
    document.querySelector("#above-the-fold #title h1") ||
    document.querySelector("h1.ytd-watch-metadata");

  if (el && el.textContent.trim()) return el.textContent.trim();

  // Fallback: page <title> tag (YouTube sets it to "Video Name - YouTube")
  const pageTitle = document.title.replace(/\s*[-–|]\s*YouTube\s*$/, "").trim();
  return pageTitle || "Unknown video";
}

// MARK: - Storage helpers ──────────────────────────────────────────────────────

function saveTimestamp(videoId, time) {
  const title = getVideoTitle();
  chrome.storage.local.get(["ytResume"], (result) => {
    const data = result.ytResume || {};
    data[videoId] = { time, title, savedAt: Date.now() };
    chrome.storage.local.set({ ytResume: data });
  });
}

function getTimestamp(videoId, callback) {
  chrome.storage.local.get(["ytResume"], (result) => {
    const data = result.ytResume || {};
    const entry = data[videoId];
    if (!entry) return callback(null);

    // Expire old entries
    const ageMs = Date.now() - entry.savedAt;
    if (ageMs > STORAGE_EXPIRY_DAYS * 24 * 60 * 60 * 1000) {
      delete data[videoId];
      chrome.storage.local.set({ ytResume: data });
      return callback(null);
    }
    callback({ time: entry.time, title: entry.title || "Unknown video" });
  });
}

function clearTimestamp(videoId) {
  chrome.storage.local.get(["ytResume"], (result) => {
    const data = result.ytResume || {};
    delete data[videoId];
    chrome.storage.local.set({ ytResume: data });
  });
}

// MARK: - Save loop ────────────────────────────────────────────────────────────

function startSaving(videoId) {
  stopSaving();
  saveTimer = setInterval(() => {
    const video = getVideo();
    if (!video || video.paused) return;
    if (video.currentTime < MIN_WATCH_SECONDS) return;

    const remaining = video.duration - video.currentTime;
    if (remaining < MIN_REMAINING_SECONDS) {
      // Near the end — clear the saved timestamp, they finished it
      clearTimestamp(videoId);
      return;
    }
    saveTimestamp(videoId, video.currentTime);
  }, SAVE_INTERVAL_MS);
}

function stopSaving() {
  if (saveTimer) {
    clearInterval(saveTimer);
    saveTimer = null;
  }
}

// MARK: - Overlay ──────────────────────────────────────────────────────────────

function removeOverlay() {
  if (overlayEl) {
    overlayEl.classList.add("ytresume-hide");
    setTimeout(() => overlayEl?.remove(), 300);
    overlayEl = null;
  }
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

function injectOverlay(videoId, savedTime, videoTitle) {
  removeOverlay();

  const video = getVideo();
  if (!video) return;

  // Don't pause — overlay shows while video plays, seeking happens on confirm
  const container =
    document.querySelector("#movie_player") ||
    document.querySelector(".html5-video-container") ||
    document.body;

  // Truncate long titles for display
  const displayTitle =
    videoTitle.length > 55 ? videoTitle.slice(0, 52) + "…" : videoTitle;

  overlayEl = document.createElement("div");
  overlayEl.className = "ytresume-overlay";
  overlayEl.innerHTML = `
    <div class="ytresume-card">
      <div class="ytresume-icon">⏎</div>
      <div class="ytresume-title">Continue watching?</div>
      <div class="ytresume-video-name">${displayTitle}</div>
      <div class="ytresume-subtitle">You left off at <span class="ytresume-time">${formatTime(savedTime)}</span></div>
      <div class="ytresume-actions">
        <button class="ytresume-btn ytresume-btn-resume">
          Resume <span class="ytresume-badge" id="ytresume-countdown">${COUNTDOWN_SECONDS}</span>
        </button>
        <button class="ytresume-btn ytresume-btn-restart">Start over</button>
      </div>
      <div class="ytresume-progress">
        <div class="ytresume-progress-bar" id="ytresume-progress-bar"></div>
      </div>
    </div>
  `;

  container.appendChild(overlayEl);

  // Animate in
  requestAnimationFrame(() => overlayEl?.classList.add("ytresume-show"));

  // Countdown
  let remaining = COUNTDOWN_SECONDS;
  const countdownEl = overlayEl.querySelector("#ytresume-countdown");
  const progressBar = overlayEl.querySelector("#ytresume-progress-bar");

  progressBar.style.transition = `width ${COUNTDOWN_SECONDS}s linear`;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      progressBar.style.width = "100%";
    });
  });

  countdownTimer = setInterval(() => {
    remaining--;
    if (countdownEl) countdownEl.textContent = remaining;
    if (remaining <= 0) {
      clearInterval(countdownTimer);
      countdownTimer = null;
      doResume(video, savedTime);
    }
  }, 1000);

  // Buttons
  overlayEl
    .querySelector(".ytresume-btn-resume")
    .addEventListener("click", () => {
      doResume(video, savedTime);
    });

  overlayEl
    .querySelector(".ytresume-btn-restart")
    .addEventListener("click", () => {
      clearTimestamp(videoId);
      removeOverlay();
      video.currentTime = 0;
    });
}

function doResume(video, savedTime) {
  removeOverlay();
  video.currentTime = savedTime;
}

// MARK: - Video init ───────────────────────────────────────────────────────────

function onVideoReady(videoId) {
  const video = getVideo();
  if (!video) return;

  getTimestamp(videoId, (entry) => {
    if (entry && entry.time > MIN_WATCH_SECONDS) {
      const show = () => injectOverlay(videoId, entry.time, entry.title);
      if (video.readyState >= 1) {
        show();
      } else {
        video.addEventListener("loadedmetadata", show, { once: true });
      }
    }
    startSaving(videoId);
  });
}

function waitForVideo(videoId, attempts = 0) {
  const video = getVideo();
  if (video) {
    onVideoReady(videoId);
  } else if (attempts < 20) {
    setTimeout(() => waitForVideo(videoId, attempts + 1), 300);
  }
}

// MARK: - SPA navigation detection ─────────────────────────────────────────────

function handleNavigation() {
  const newVideoId = getVideoId();

  if (newVideoId === currentVideoId) return;

  // Leaving a video
  if (currentVideoId) {
    stopSaving();
    removeOverlay();
  }

  currentVideoId = newVideoId;

  if (newVideoId) {
    setTimeout(() => waitForVideo(newVideoId), 800);
  }
}

let lastUrl = location.href;
const navObserver = new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    handleNavigation();
  }
});

navObserver.observe(document.body, { childList: true, subtree: true });

handleNavigation();
