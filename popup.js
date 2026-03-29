// ─── YT Resumé · popup.js ─────────────────────────────────────────────────

function formatTime(seconds) {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function render(data) {
  const list = document.getElementById("video-list");
  const statCount = document.getElementById("stat-count");
  const statOldest = document.getElementById("stat-oldest");

  const entries = Object.entries(data);
  statCount.textContent = entries.length;

  if (entries.length === 0) {
    list.innerHTML = `<div class="empty">No saved positions yet.<br/>Start watching a video!</div>`;
    statOldest.textContent = "—";
    return;
  }

  // Oldest entry in days
  const oldest = Math.min(...entries.map(([, v]) => v.savedAt));
  const days = Math.ceil((Date.now() - oldest) / (1000 * 60 * 60 * 24));
  statOldest.textContent = days;

  // Sort by most recently saved
  entries.sort((a, b) => b[1].savedAt - a[1].savedAt);

  list.innerHTML = entries.map(([videoId, entry]) => {
    const title = entry.title || videoId;
    const displayTitle = title.length > 34 ? title.slice(0, 31) + "…" : title;
    const url = `https://youtube.com/watch?v=${videoId}`;
    return `
    <div class="video-item" data-id="${videoId}">
      <a class="video-title" href="${url}" target="_blank" title="${title}">${displayTitle}</a>
      <span class="video-time">${formatTime(entry.time)}</span>
      <button class="video-delete" data-id="${videoId}" title="Remove">×</button>
    </div>
  `}).join("");

  // Delete buttons
  list.querySelectorAll(".video-delete").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.target.dataset.id;
      chrome.storage.local.get(["ytResume"], (result) => {
        const d = result.ytResume || {};
        delete d[id];
        chrome.storage.local.set({ ytResume: d }, () => render(d));
      });
    });
  });
}

// Load and render
chrome.storage.local.get(["ytResume"], (result) => {
  render(result.ytResume || {});
});

// Clear all
document.getElementById("btn-clear").addEventListener("click", () => {
  chrome.storage.local.set({ ytResume: {} }, () => render({}));
});
