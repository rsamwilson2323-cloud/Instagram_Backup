# 📸 Instagram Backup — Personal Media Backup Tool

> **Back up your Instagram memories. Save posts, reels, carousels, profile pictures, and story highlights directly to your computer.**

Instagram Backup is a browser-based JavaScript utility designed to help users save their Instagram media locally. It scans accessible Instagram page data, collects media URLs, and downloads available content into organized folders on your computer.

Built using JavaScript and native browser APIs, the tool works directly in the browser without requiring a separate application or external packages.

## ✨ Features

- **Posts Backup:** Download accessible Instagram photo and video posts.
- **Reels Backup:** Collect and download available Instagram reels.
- **Carousel Support:** Save multiple images or videos from carousel posts.
- **Highlights Backup:** Optionally download accessible story highlight media.
- **Profile Picture:** Save the profile picture of the selected account.
- **Automatic Scrolling:** Scroll through profile grids to discover additional posts and reels.
- **Organized Downloads:** Automatically create folders for different types of media.
- **CSV Export:** Generate a `links.csv` file containing post types, dates, links, and filenames.
- **Duplicate Detection:** Skip files that already exist in the destination folder.
- **Retry Mechanism:** Retry media that could not be collected during the initial process.
- **Download Statistics:** Display saved, skipped, and failed download counts.
- **Error Logging:** Generate diagnostic files when some media cannot be downloaded.

## 🛠️ Technologies Used

- JavaScript (ES6+)
- HTML DOM Manipulation
- Fetch API
- XMLHttpRequest
- File System Access API
- Browser Storage and File Handling
- Asynchronous Programming (Promises and Async/Await)

## 💻 Requirements

- Windows, macOS, or Linux desktop computer
- Google Chrome or Microsoft Edge
- Active internet connection
- Logged-in Instagram browser session
- Permission to access a local folder for saving files

**Note:** The File System Access API is required. Use a supported desktop browser.

## 🚀 Installation & Usage

### Step 1 — Open Instagram

1. Open Google Chrome or Microsoft Edge.
2. Visit [Instagram](https://www.instagram.com/).
3. Log in to your own account.
4. Navigate to your profile.
5. Wait for the profile posts grid to load.

### Step 2 — Open Developer Console

1. Press `F12` or `Ctrl + Shift + J`.
2. Open the **Console** tab.
3. Copy the complete contents of `Instagram_Backup.js`.
4. Paste the code into the console.
5. Execute the script.

**Important:** Only execute code that you have inspected and understand. Never paste unknown scripts into your browser console.

### Step 3 — Start Backup

1. A purple **Download Instagram Backup** button appears in the top-right corner.
2. Click the button.
3. Select the destination folder on your computer.
4. Enter the Instagram username without `@`.
5. Choose whether to download story highlights.
6. Allow the backup process to run.

### Step 4 — Access Your Backup

The tool creates an organized folder structure similar to the following:

```text
Instagram_Backup/
│
└── Username/
    │
    ├── Posts_and_Reels/
    │   ├── 2026-01-15_shortcode.jpg
    │   ├── 2026-01-16_shortcode.mp4
    │   └── 2026-01-17_shortcode_01.jpg
    │
    ├── Highlights/
    │   ├── Highlight_Name/
    │   │   ├── 001_2026-01-15.jpg
    │   │   └── 002_2026-01-16.mp4
    │
    ├── Profile_Picture/
    │   └── profile_pic.jpg
    │
    └── links.csv
```

Additional diagnostic files may be created if some media cannot be collected:

- `not_downloaded_links.txt` — links to media that could not be downloaded.
- `debug_keys.txt` — diagnostic information about unavailable media data.

## ⚙️ How It Works

1. **Page Data Collection:** Observes accessible Instagram network responses and page scripts to identify media information.
2. **Media Discovery:** Collects post and reel links from the profile grid.
3. **Automatic Navigation:** Opens posts and reels to collect additional accessible media information.
4. **Media Extraction:** Identifies image and video URLs, including carousel items.
5. **Local Download:** Uses the browser's File System Access API to save media directly to the selected folder.
6. **Backup Organization:** Sorts downloaded content into folders and generates a CSV index.
7. **Completion Report:** Displays download statistics and reports any errors.

## ⚠️ Limitations

- Instagram may change its website structure, internal APIs, or response formats, which can affect compatibility.
- Some private, restricted, unavailable, or expired media may not be accessible.
- Certain videos, carousels, or highlights may not be fully captured.
- Download success depends on browser permissions and media availability.
- This is a browser-based utility, not an official Instagram application or API integration.

## 🔐 Privacy & Responsible Use

- Use this tool only for your own account or content you have explicit permission to back up.
- Respect Instagram's terms, copyright, and content ownership rights.
- Do not use it to collect private content or access accounts without authorization.
- Your browser session remains in your browser; never share session cookies, passwords, or authentication tokens.
- Downloaded media is saved locally to the folder you select.

## 📌 Project Information

| Detail | Information |
|---|---|
| Project Name | Instagram Backup |
| Language | JavaScript |
| Platform | Desktop Browser |
| Browser Support | Chrome / Edge |
| Project Type | Browser-Based Backup Utility |
| License | See [LICENSE](LICENSE) |

## 👨‍💻 Author

**Sam Wilson**

GitHub: [@rsamwilson2323-cloud](https://github.com/rsamwilson2323-cloud)

## ⭐ Support

If you find this project useful, consider giving the repository a ⭐ on GitHub!

**Repository:** [Instagram_Backup](https://github.com/rsamwilson2323-cloud/Instagram_Backup)

---

*Instagram Backup is an independent, unofficial project and is not affiliated with, endorsed by, or sponsored by Instagram or Meta.*
