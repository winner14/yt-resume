// ─── YT Resumé · background.js ────────────────────────────────────────────
// Service worker — handles periodic storage cleanup

const EXPIRY_DAYS = 60;

chrome.runtime.onInstalled.addListener(() => {
  cleanupOldEntries();
  chrome.alarms.create("dailyCleanup", { periodInMinutes: 1440 });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "dailyCleanup") cleanupOldEntries();
});

function cleanupOldEntries() {
  chrome.storage.local.get(["ytResume"], (result) => {
    const data = result.ytResume || {};
    const now = Date.now();
    const expiryMs = EXPIRY_DAYS * 24 * 60 * 60 * 1000;
    let changed = false;

    for (const videoId in data) {
      if (now - data[videoId].savedAt > expiryMs) {
        delete data[videoId];
        changed = true;
      }
    }

    if (changed) chrome.storage.local.set({ ytResume: data });
  });
}
