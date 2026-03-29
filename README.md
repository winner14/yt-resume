# YT Resumé — Browser Extension

Saves your position in YouTube videos. Next time you return, a popup asks if you want to resume with a countdown that auto-resumes if you don't dismiss it.

---

## How It Works

### Saving

- Every **5 seconds**, while a video is playing, the current timestamp is saved to `chrome.storage.local` keyed by the YouTube video ID (`?v=xxxxx`)
- Timestamps are **not saved** if you've watched less than 10 seconds (avoids false saves)
- If you're within the last **15 seconds** of a video, the saved timestamp is **deleted** (you finished it)
- Entries older than **60 days** are automatically cleaned up

### Resuming

- When you navigate to a video that has a saved timestamp, an overlay appears over the player
- The overlay shows the video title, saved time, and starts an **8-second countdown**
- If the countdown hits zero → automatically seeks to the saved position
- Click **Resume** to seek immediately
- Click **Start over** to clear the saved timestamp and watch from the beginning

---

## How to Install

1. Go to the [Releases](../../releases) page and download the latest `yt-resume.zip`
2. Unzip the file
3. Open your browser's extensions page (see the Supported Browsers table below for your browser)
4. Enable **Developer mode** (top right toggle)
5. Click **Load unpacked** and select the unzipped `yt-resume` folder
6. Open YouTube — it's live!

---

## File Structure

```
yt-resume/
├── manifest.json
├── content.js
├── overlay.css
├── background.js
├── popup.html
├── popup.js
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Supported Browsers

| Browser     | Supported               | Extensions Page        |
| ----------- | ----------------------- | ---------------------- |
| **Brave**   | ✅                      | `brave://extensions`   |
| **Chrome**  | ✅                      | `chrome://extensions`  |
| **Edge**    | ✅                      | `edge://extensions`    |
| **Opera**   | ✅                      | `opera://extensions`   |
| **Vivaldi** | ✅                      | `vivaldi://extensions` |
| **Firefox** | ⚠️ Minor changes needed | `about:debugging`      |
| **Safari**  | ❌ Not supported        | —                      |

### Firefox setup

Two small changes needed before loading:

1. In `manifest.json`, change `manifest_version` to `2`
2. Replace `"background": { "service_worker": "background.js" }` with `"background": { "scripts": ["background.js"] }`
3. Load via `about:debugging` → This Firefox → Load Temporary Add-on

---

## Customisation

In `content.js`, at the top, you can tweak:

| Constant                | Default | Description                      |
| ----------------------- | ------- | -------------------------------- |
| `SAVE_INTERVAL_MS`      | 5000    | How often to save (ms)           |
| `COUNTDOWN_SECONDS`     | 8       | Countdown before auto-resume     |
| `MIN_WATCH_SECONDS`     | 10      | Min watch time before saving     |
| `MIN_REMAINING_SECONDS` | 15      | Clear save if this close to end  |
| `STORAGE_EXPIRY_DAYS`   | 60      | Auto-delete entries after N days |
