/* ==========================================================================
   Liquid Glass Concept Logic
   Handles drag interactions, liquid gooey effects, WebGL / SVG rendering,
   real-time clock updates, and interactive control center widgets.
   ========================================================================== */

// DOM Selectors
const screenRoot = document.getElementById("phone-screen-root");
const dynamicIsland = document.getElementById("phone-dynamic-island");
const statusTime = document.getElementById("status-time-display");
const homeTime = document.getElementById("home-time-display");
const homeDate = document.getElementById("home-date-display");
const gooeyDrop = document.getElementById("gooey-liquid-drop");

// Control elements in desktop panel
const sliderRefraction = document.getElementById("slider-refraction");
const sliderBlur = document.getElementById("slider-blur");
const valRefraction = document.getElementById("val-refraction");
const valBlur = document.getElementById("val-blur");

// ==========================================================================
// 1. Time and Date Updates
// ==========================================================================
function updateDateTime() {
  const now = new Date();

  // Format hours and minutes
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const timeStr = `${hours}:${minutes}`;

  // Update UI time
  if (statusTime) statusTime.textContent = timeStr;
  if (homeTime) homeTime.textContent = timeStr;

  document
    .querySelectorAll(".drawer-time")
    .forEach((el) => (el.textContent = timeStr));

  // Format date (e.g. "Tue, Jul 28")
  const options = { weekday: "short", month: "short", day: "numeric" };
  const dateStr = now.toLocaleDateString("en-US", options);
  if (homeDate) homeDate.textContent = dateStr;
  document
    .querySelectorAll(".drawer-date")
    .forEach((el) => (el.textContent = dateStr));

  // Sync internal page clocks if they exist
  document
    .querySelectorAll(".time")
    .forEach((el) => (el.textContent = timeStr));
  document
    .querySelectorAll(".date")
    .forEach((el) => (el.textContent = dateStr));
}
setInterval(updateDateTime, 1000);
updateDateTime();

// ==========================================================================
// 2. LiquidGlass Engine Management (SVG Displacement)
// ==========================================================================
function updateGlassConfig() {
  const refractionVal = sliderRefraction
    ? parseFloat(sliderRefraction.value)
    : 0.85;
  const blurVal = sliderBlur ? parseInt(sliderBlur.value) : 17;

  // Update labels if they exist
  if (valRefraction) valRefraction.textContent = refractionVal.toFixed(2);
  if (valBlur) valBlur.textContent = `${blurVal}px`;

  // For SVG fallback, we update CSS filter variables
  const drawer = document.getElementById("notification-drawer");
  if (drawer) {
    drawer.style.backdropFilter = `url(#liquid-refraction-svg) blur(${blurVal}px)`;
  }
  const turb = document.querySelector("#liquid-refraction-svg feTurbulence");
  const displace = document.querySelector(
    "#liquid-refraction-svg feDisplacementMap",
  );
  if (turb)
    turb.setAttribute(
      "baseFrequency",
      (0.01 + refractionVal * 0.01).toFixed(3),
    );
  if (displace) displace.setAttribute("scale", (refractionVal * 25).toFixed(0));
}

if (sliderRefraction)
  sliderRefraction.addEventListener("input", updateGlassConfig);
if (sliderBlur) sliderBlur.addEventListener("input", updateGlassConfig);

// App Icons clicks micro-animations
const appIcons = document.querySelectorAll(".app-icon");
appIcons.forEach((icon) => {
  icon.addEventListener("click", () => {
    icon.style.transform = "scale(0.85)";
    setTimeout(() => {
      icon.style.transform = "";
    }, 150);
  });
});

// ==========================================================================
// 6. Dynamic Page & Modal App Loader (Ported from homeScript.js)
// ==========================================================================
const fetchGetText = async (url) => {
  const finalUrl =
    typeof window.getApiUrl === "function" ? window.getApiUrl(url) : url;
  const result = await fetch(finalUrl);
  return await result.text();
};
window.fetchGetText = fetchGetText; // Expose globally for pages scripts

const loadPages = async () => {
  const pages = ["dashboard", "tools", "controls", "monitor"];
  const loadPromises = pages.map(async (page) => {
    try {
      const htmlResponse = await fetch(`pages/${page}/${page}.html`);
      if (!htmlResponse.ok) throw new Error(`HTML for ${page} failed`);
      const htmlText = await htmlResponse.text();
      const slide = document.querySelector(
        `.swiper-slide[data-page="${page}"]`,
      );
      if (slide) {
        slide.innerHTML = htmlText;
      }

      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `pages/${page}/${page}.css`;
      document.head.appendChild(link);

      return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = `pages/${page}/${page}.js`;
        script.onload = () => {
          const setupFuncName = `setup${page.charAt(0).toUpperCase() + page.slice(1)}Page`;
          if (typeof window[setupFuncName] === "function") {
            window[setupFuncName]();
          }
          resolve();
        };
        script.onerror = () => reject(new Error(`Script for ${page} failed`));
        document.body.appendChild(script);
      });
    } catch (error) {
      console.error(`Error loading page ${page}:`, error);
    }
  });

  await Promise.all(loadPromises);

  // Initialize Swiper Slider inside our dashboard modal container
  window.swiperInstance = new Swiper("#swiper", {
    direction: "horizontal",
    loop: false,
    pagination: {
      el: ".swiper-pagination",
      clickable: true,
    },
  });
};

const loadApps = async () => {
  const apps = ["filemanager", "gallery", "imagepreview"];
  const loadPromises = apps.map(async (app) => {
    try {
      const htmlResponse = await fetch(`Apps/${app}/${app}.html`);
      if (htmlResponse.ok) {
        const htmlText = await htmlResponse.text();
        const wrapper = document.createElement("div");
        wrapper.innerHTML = htmlText;
        const phoneScreen = document.getElementById("phone-screen-root");
        if (phoneScreen) {
          phoneScreen.appendChild(wrapper);
        } else {
          document.body.appendChild(wrapper);
        }
      }

      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `Apps/${app}/${app}.css`;
      document.head.appendChild(link);

      return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = `Apps/${app}/${app}.js`;
        script.onload = () => resolve();
        script.onerror = () =>
          reject(new Error(`Script for app ${app} failed`));
        document.body.appendChild(script);
      });
    } catch (e) {
      console.error(`Failed to load App: ${app}`, e);
    }
  });
  await Promise.all(loadPromises);
};

// Helper function to update iOS Status Bar Battery & Text
function updateBatteryUI(level) {
  const levelBar = document.querySelector(".battery-level");
  const textEl = document.querySelector(".battery-text, #battery-text-display");
  const batteryLevelElement = document.querySelector("#batteryLevel");

  const numVal = parseInt(level, 10);
  if (isNaN(numVal)) return;

  if (levelBar) {
    levelBar.style.width = `${numVal}%`;
    if (numVal <= 20) {
      levelBar.style.backgroundColor = "#ef4444";
    } else if (numVal <= 40) {
      levelBar.style.backgroundColor = "#f59e0b";
    } else {
      levelBar.style.backgroundColor = "#10b981";
    }
  }

  if (textEl) {
    textEl.textContent = `${numVal}%`;
  }

  if (batteryLevelElement) {
    batteryLevelElement.innerText = `${numVal}%`;
  }
}
window.updateBatteryUI = updateBatteryUI;

// Global Variables fetch (Model, Battery, Mode)
const sendVar = (command) => {
  fetch(window.getApiUrl(`/variable?status=${encodeURIComponent(command)}`))
    .then((response) => response.json())
    .then((variableValue) => {
      if (variableValue && variableValue.batteryLevel) {
        updateBatteryUI(variableValue.batteryLevel);
      }
    })
    .catch((error) => {
      console.error("Error fetching variable value:", error);
    });
};
window.sendVar = sendVar;

// Global Phone Status sync (App, Shared Files, Current Song, Battery)
const updatePhoneStatus = async () => {
  const controller = new AbortController();
  const signal = controller.signal;

  try {
    const responsePromise = fetch(window.getApiUrl("/phonestatus"), { signal });
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 1000);

    const response = await responsePromise;
    clearTimeout(timeoutId);

    let text = await response.text();
    text = text.replace(/:\s*%[A-Za-z0-9_]+/g, ": null");
    text = text.replace(/:\s*(?=\s*\})/g, ": null");
    const data = JSON.parse(text);

    // 1. Sync Battery level & text
    if (
      data.battery &&
      data.battery.state &&
      !data.battery.state.startsWith("%")
    ) {
      updateBatteryUI(data.battery.state);
    }

    // 2. Sync Current Opened App (display on controls page)
    if (data.currentOpenedApp && data.currentOpenedApp.app) {
      const appName = data.currentOpenedApp.app;
      const currentAppEl = document.querySelector("#current_app");
      if (currentAppEl) {
        if (
          appName &&
          !appName.startsWith("%") &&
          appName.toLowerCase() !== "null"
        ) {
          currentAppEl.textContent = `Current Opened App: ${appName}`;
        } else {
          currentAppEl.textContent = "No app currently open";
        }
      }
    }

    // 3. Update shared files queue if display functions exist
    if (
      data.sharedFiles &&
      data.sharedFiles.files &&
      data.sharedFiles.files !== "%RS_file_send"
    ) {
      const files = data.sharedFiles.files
        .split(",")
        .filter((file) => file.trim() !== "");
      if (files.length > 0) {
        if (typeof window.displaySharedFiles === "function") {
          window.displaySharedFiles(files);
        }
      } else {
        if (typeof window.hideSharedFiles === "function") {
          window.hideSharedFiles();
        }
      }
    } else {
      if (typeof window.hideSharedFiles === "function") {
        window.hideSharedFiles();
      }
    }

    // 4. Sync current playing song if updated
    if (
      data.currentSong &&
      data.currentSong.song &&
      !data.currentSong.song.startsWith("%par")
    ) {
      const rawSong = data.currentSong.song;
      const songElements = document.querySelectorAll(
        "#current_song, .song-title",
      );
      songElements.forEach((el) => {
        el.textContent = `${rawSong}`;
      });

      const artistElements = document.querySelectorAll(".song-artist");
      artistElements.forEach((el) => {
        if (rawSong.includes(" - ")) {
          const parts = rawSong.split(" - ");
          el.textContent = parts[parts.length - 1].trim();
        } else {
          el.textContent = "";
        }
      });
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      console.error("Error updating phone status:", error);
    }
  }
};
window.updatePhoneStatus = updatePhoneStatus;

// Clipboard sync poll
const updateClipboard = async () => {
  const controller = new AbortController();
  const signal = controller.signal;

  try {
    const responsePromise = fetch(window.getApiUrl("/clipboard"), { signal });
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 1000);

    const response = await responsePromise;
    clearTimeout(timeoutId);

    if (!response.ok) throw new Error("Failed to fetch clipboard data");
    const clip = await response.text();

    const clipTextEl = document.querySelector("#ClipText");
    if (clipTextEl && clip && clip.trim() !== "<!DOCTYPE html>") {
      clipTextEl.value = clip;
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      console.error("Error updating clipboard:", error);
    }
  }
};
window.updateClipboard = updateClipboard;

// ==========================================================================
// 6.5 Authentication & Session Management
// ==========================================================================
function logOut() {
  localStorage.removeItem("TaskerAT");
  window.location.href = "Lockscreen.html";
}
window.logOut = logOut;

// ==========================================================================
// 7. Application Startup
// ==========================================================================
window.addEventListener("load", () => {
  setTimeout(() => {
    updateGlassConfig();
  }, 300);

  // Authenticate and load modules
  const token = localStorage.getItem("TaskerAT");
  if (token) {
    fetch(window.getApiUrl("/auth"), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => {
        if (response.status === 200) {
          return response.text();
        } else {
          localStorage.removeItem("TaskerAT");
          window.location.href = "Lockscreen.html";
          throw new Error("Authentication failed");
        }
      })
      .then((responseText) => {
        localStorage.setItem("TaskerAT", responseText);

        // Load modal apps & pages
        loadPages()
          .then(() => loadApps())
          .then(() => {
            // Start loops
            setInterval(updateClipboard, 1000);
            setInterval(updatePhoneStatus, 1000);
            sendVar("status");
          });
      })
      .catch((error) => {
        console.error("Error during authentication:", error);
        localStorage.removeItem("TaskerAT");
        window.location.href = "Lockscreen.html";
      });
  }
});
