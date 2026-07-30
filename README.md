# Tasker HTTP Local Web Server Dashboard

A premium, feature-rich web dashboard served locally from an Android device (via Tasker). It allows controlling media, monitoring phone metrics, requesting/uploading files, browsing files with live thumbnails, viewing a media gallery, and more.

## Features

- **Dynamic Modular SPA Loader**: Pages (`dashboard`, `tools`, `controls`, `monitor`, `notifications`) are loaded dynamically as HTML templates, scripts, and stylesheets on page load.
- **PASSCODE LOCKSCREEN**: Integrated passcode authentication with fingerprint simulation and lock status validation.
- **MODULAR MODAL APPS (`Apps/` folder)**:
  - 📂 **File Manager**: Sequential single-threaded queue loading for live image thumbnails (solving concurrency limits on mobile), color-coded extension badges, and folder navigation.
  - 🖼️ **Media Gallery**: Photos-style square layout that filters folders and displays images only.
  - 🔍 **Image Lightbox Preview**: Interactive image preview lightbox modal with zoom transitions and direct download action.
- **REUSABLE PROGRESS WIDGETS**: Custom `<progress-bar-component>` HTML element and standard class wrappers that support gradient fills and text formatting for downloads/file requests.
- **CONTROLS PANEL**: Responsive media playback buttons, glassmorphic card grids, and volume selectors optimized for wrapping layouts.

## Directory Structure

```text
HTTP_LOCAL_SERVER/
├── Apps/                        # Modular modal overlays (dynamic injection)
│   ├── filemanager/             # File manager browser with thumbnails
│   ├── gallery/                 # Media gallery grid (images and folders only)
│   └── imagepreview/            # Fullscreen lightbox photo previewer
├── components/                  # Shared components
│   └── progressbar/             # Reusable ProgressBarElement (web component)
├── css/                         # Core stylesheet styles
│   ├── home.css
│   └── LockscreenStyle.css
├── images/                      # App asset icons and illustrations
├── js/                          # Core scripts
│   ├── homeScript.js            # SPA page/app loader and clock loop
│   └── LockscreenScript.js      # Auth check, passcode input logic
├── pages/                       # SPA Swipe slides content
│   ├── controls/                # Media playback, volume sliders, buttons
│   ├── dashboard/               # Shared Files queue download lists
│   ├── monitor/                 # System statistics
│   ├── notifications/           # Phone notification log
│   └── tools/                   # File uploading and file requests
├── favicon.png                  # Project icon
├── home.html                    # SPA Main desktop frame shell
├── Lockscreen.html              # Lock screen auth gate
└── Http_Server.prj.xml          # Tasker XML project backend definition
```

## Setup & Running

1. Import `Http_Server.prj.xml` into your **Tasker** application on Android.
2. Enable Tasker's HTTP server configuration (which serves files from `/storage/emulated/0/HTTP_LOCAL_SERVER/` on port `8000`).
3. Connect your host device and phone to the same local Wi-Fi network.
4. Access the dashboard from any browser:
   ```text
   http://<YOUR_PHONE_IP>:8000/HTTP_LOCAL_SERVER/home.html
   ```
5. Enter the passcode configured in your Tasker variables.

## Tech Stack

- **Frontend**: HTML5, Vanilla JavaScript, CSS3 variables, Swiper.js.
- **Backend**: Tasker (Android Automation Web Server).
