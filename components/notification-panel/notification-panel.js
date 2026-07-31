/* ==========================================================================
   Notification Panel & Control Center Component Logic
   ========================================================================== */

(function () {
  // State Variables
  let drawer = null;
  let screenRoot = null;

  let isDragging = false;
  let startY = 0;
  function getMinTranslateY() {
    if (drawer && drawer.offsetHeight > 0) {
      return -drawer.offsetHeight;
    }
    return -(screenRoot ? screenRoot.offsetHeight : 820);
  }
  let currentTranslateY = getMinTranslateY(); // start closed (completely off-screen)
  const maxTranslateY = 0;
  let dragProgress = 0;

  let lastY = 0;
  let lastTime = 0;
  let velocity = 0;

  // Track list for Music Player
  const tracks = [
    {
      title: "Ethereal Waves",
      artist: "Antigravity Shaders",
      color: "linear-gradient(45deg, #ec4899, #8b5cf6, #3b82f6)",
    },
    {
      title: "Liquid Glass",
      artist: "Shader Labs",
      color: "linear-gradient(45deg, #10b981, #3b82f6, #6366f1)",
    },
    {
      title: "Neon Dreams",
      artist: "Retro Synth",
      color: "linear-gradient(45deg, #f59e0b, #ec4899, #10b981)",
    },
  ];
  let currentTrackIndex = 0;
  let isPlaying = false;

  let currentDrawerSlide = 0; // 0 = Notifications, 1 = Quick Settings

  function initComponent() {
    screenRoot = document.getElementById("phone-screen-root");
    drawer = document.getElementById("notification-drawer");

    if (!drawer && screenRoot) {
      fetch("components/notification-panel/notification-panel.html")
        .then((res) => res.text())
        .then((html) => {
          const tempDiv = document.createElement("div");
          tempDiv.innerHTML = html.trim();
          const drawerNode = tempDiv.firstElementChild;
          if (drawerNode) {
            screenRoot.appendChild(drawerNode);
            drawer = drawerNode;
            currentTranslateY = getMinTranslateY();
            drawer.style.transform = `translateY(${currentTranslateY}px)`;
            setupEventListeners();
          }
        })
        .catch((err) =>
          console.error("Failed to load notification panel HTML:", err),
        );
    } else if (drawer) {
      currentTranslateY = getMinTranslateY();
      drawer.style.transform = `translateY(${currentTranslateY}px)`;
      setupEventListeners();
    }
  }

  function setupEventListeners() {
    if (!drawer) return;

    // 1. Vertical Drawer Dragging
    const topDragTrigger = document.getElementById("phone-status-bar");
    const bottomDragTrigger = drawer.querySelector(".drawer-drag-handle-bar");

    function handleDragStart(clientY) {
      isDragging = true;
      startY = clientY;
      lastY = clientY;
      lastTime = performance.now();
      velocity = 0;
      drawer.style.transition = "none";
    }

    function handleDragMove(clientY) {
      if (!isDragging) return;

      const minTranslateY = getMinTranslateY();
      const now = performance.now();
      const dt = now - lastTime;
      const dy = clientY - lastY;

      if (dt > 0) {
        velocity = Math.abs(dy / dt);
      }
      lastTime = now;
      lastY = clientY;

      const deltaY = clientY - startY;
      let newY = currentTranslateY + deltaY;
      newY = Math.max(minTranslateY, Math.min(newY, maxTranslateY));
      dragProgress = (newY - minTranslateY) / (maxTranslateY - minTranslateY);

      drawer.style.transform = `translateY(${newY}px)`;
    }

    function handleDragEnd() {
      if (!isDragging) return;
      isDragging = false;
      drawer.style.transition = "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)";
      const minTranslateY = getMinTranslateY();

      if (dragProgress > 0.45) {
        currentTranslateY = maxTranslateY;
        drawer.style.transform = `translateY(${maxTranslateY}px)`;
        if (screenRoot) screenRoot.classList.add("drawer-open");
        startNotificationPolling();
      } else {
        currentTranslateY = minTranslateY;
        drawer.style.transform = `translateY(${minTranslateY}px)`;
        if (screenRoot) screenRoot.classList.remove("drawer-open");
        stopNotificationPolling();
      }
    }

    function openNotificationDrawer() {
      if (!drawer) return;
      currentTranslateY = maxTranslateY;
      drawer.style.transition = "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)";
      drawer.style.transform = `translateY(${maxTranslateY}px)`;
      if (screenRoot) screenRoot.classList.add("drawer-open");
      startNotificationPolling();
    }
    window.openNotificationDrawer = openNotificationDrawer;

    function closeNotificationDrawer() {
      if (!drawer) return;
      const minTranslateY = getMinTranslateY();
      currentTranslateY = minTranslateY;
      drawer.style.transition = "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)";
      drawer.style.transform = `translateY(${minTranslateY}px)`;
      if (screenRoot) screenRoot.classList.remove("drawer-open");
      stopNotificationPolling();
    }
    window.closeNotificationDrawer = closeNotificationDrawer;

    if (topDragTrigger) {
      topDragTrigger.addEventListener("mousedown", (e) => {
        if (
          e.target.closest(".status-icons") ||
          e.target.closest("#status-time-display")
        )
          return;
        handleDragStart(e.clientY);
      });
      topDragTrigger.addEventListener(
        "touchstart",
        (e) => {
          if (
            e.target.closest(".status-icons") ||
            e.target.closest("#status-time-display")
          )
            return;
          handleDragStart(e.touches[0].clientY);
        },
        { passive: true },
      );
    }

    if (bottomDragTrigger) {
      bottomDragTrigger.addEventListener("mousedown", (e) =>
        handleDragStart(e.clientY),
      );
      bottomDragTrigger.addEventListener(
        "touchstart",
        (e) => handleDragStart(e.touches[0].clientY),
        { passive: true },
      );
    }

    window.addEventListener("mousemove", (e) => handleDragMove(e.clientY));
    window.addEventListener("mouseup", () => handleDragEnd());

    window.addEventListener(
      "touchmove",
      (e) => {
        if (isDragging) handleDragMove(e.touches[0].clientY);
      },
      { passive: false },
    );

    window.addEventListener("touchend", () => handleDragEnd());

    // 2. Horizontal 2-Slide Navigation
    const slidesTrack = drawer.querySelector("#drawer-slides-track");
    const slidesViewport = drawer.querySelector(".drawer-slides-viewport");
    const dots = drawer.querySelectorAll(".drawer-dot");

    function goToDrawerSlide(index, duration = 350) {
      currentDrawerSlide = index;
      if (slidesTrack) {
        slidesTrack.style.transition = `transform ${duration}ms cubic-bezier(0.16, 1, 0.3, 1)`;
        slidesTrack.style.transform = `translateX(-${index * 50}%)`;
      }
      dots.forEach((dot, i) => {
        if (i === index) dot.classList.add("active");
        else dot.classList.remove("active");
      });
    }

    dots.forEach((dot) => {
      dot.addEventListener("click", (e) => {
        e.stopPropagation();
        const slideIdx = parseInt(dot.getAttribute("data-slide"));
        goToDrawerSlide(slideIdx);
      });
    });

    if (slidesViewport && slidesTrack) {
      let isDraggingSlideTrack = false;
      let startX = 0;
      let startY = 0;
      let initialTranslateX = 0;
      let currentTranslateX = 0;
      let isHorizontalGesture = null;
      let viewportWidth = 0;
      let dragStartTime = 0;

      function getViewportWidth() {
        return slidesViewport.clientWidth || 360;
      }

      function handleSlideDragStart(clientX, clientY, target) {
        if (
          target &&
          (target.closest(".qs-circle-toggle") ||
            target.closest(".network-card") ||
            target.closest(".vertical-slider-card") ||
            target.closest("button") ||
            target.closest(".clear-all"))
        ) {
          return;
        }

        isDraggingSlideTrack = true;
        isHorizontalGesture = null;
        startX = clientX;
        startY = clientY;
        dragStartTime = performance.now();
        viewportWidth = getViewportWidth();

        initialTranslateX = -currentDrawerSlide * viewportWidth;
        currentTranslateX = initialTranslateX;
        slidesTrack.style.transition = "none";
      }

      function handleSlideDragMove(clientX, clientY) {
        if (!isDraggingSlideTrack) return;

        const deltaX = clientX - startX;
        const deltaY = clientY - startY;

        if (isHorizontalGesture === null) {
          if (Math.abs(deltaX) > 6 || Math.abs(deltaY) > 6) {
            isHorizontalGesture = Math.abs(deltaX) > Math.abs(deltaY);
          }
        }

        if (isHorizontalGesture === false) return;

        if (isHorizontalGesture === true) {
          let rawTranslate = initialTranslateX + deltaX;
          const minBounds = -viewportWidth;
          const maxBounds = 0;

          if (rawTranslate > maxBounds) {
            rawTranslate = maxBounds + (rawTranslate - maxBounds) * 0.25;
          } else if (rawTranslate < minBounds) {
            rawTranslate = minBounds + (rawTranslate - minBounds) * 0.25;
          }

          currentTranslateX = rawTranslate;
          slidesTrack.style.transform = `translateX(${currentTranslateX}px)`;

          const dragProgressRatio = Math.abs(currentTranslateX) / viewportWidth;
          const activeDotIdx = dragProgressRatio > 0.5 ? 1 : 0;
          dots.forEach((dot, i) => {
            if (i === activeDotIdx) dot.classList.add("active");
            else dot.classList.remove("active");
          });
        }
      }

      function handleSlideDragEnd(clientX) {
        if (!isDraggingSlideTrack) return;
        isDraggingSlideTrack = false;

        if (isHorizontalGesture === true) {
          const deltaX = clientX - startX;
          const dragDuration = Math.max(1, performance.now() - dragStartTime);
          const velocityX = Math.abs(deltaX) / dragDuration;

          let targetSlide = currentDrawerSlide;

          if (Math.abs(deltaX) > viewportWidth * 0.22 || velocityX > 0.25) {
            if (deltaX < 0 && currentDrawerSlide === 0) {
              targetSlide = 1;
            } else if (deltaX > 0 && currentDrawerSlide === 1) {
              targetSlide = 0;
            }
          }

          goToDrawerSlide(targetSlide, 350);
        }
        isHorizontalGesture = null;
      }

      slidesViewport.addEventListener("mousedown", (e) => {
        handleSlideDragStart(e.clientX, e.clientY, e.target);
      });

      window.addEventListener("mousemove", (e) => {
        if (isDraggingSlideTrack) handleSlideDragMove(e.clientX, e.clientY);
      });

      window.addEventListener("mouseup", (e) => {
        if (isDraggingSlideTrack) handleSlideDragEnd(e.clientX);
      });

      slidesViewport.addEventListener(
        "touchstart",
        (e) => {
          handleSlideDragStart(
            e.touches[0].clientX,
            e.touches[0].clientY,
            e.target,
          );
        },
        { passive: true },
      );

      window.addEventListener(
        "touchmove",
        (e) => {
          if (isDraggingSlideTrack) {
            handleSlideDragMove(e.touches[0].clientX, e.touches[0].clientY);
            if (isHorizontalGesture === true && e.cancelable) {
              e.preventDefault();
            }
          }
        },
        { passive: false },
      );

      window.addEventListener("touchend", (e) => {
        if (isDraggingSlideTrack) {
          const endX = e.changedTouches[0]
            ? e.changedTouches[0].clientX
            : startX;
          handleSlideDragEnd(endX);
        }
      });
    }

    // 3. Quick Settings Toggles
    const allQsToggles = drawer.querySelectorAll(
      ".qs-circle-toggle, .network-card",
    );
    allQsToggles.forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.classList.toggle("active");
        if (btn.id === "toggle-plane" && btn.classList.contains("active")) {
          drawer
            .querySelectorAll("#toggle-wifi, #toggle-bt, #toggle-mobile")
            .forEach((el) => {
              el.classList.remove("active");
            });
        }
      });
    });

    // 4. Vertical Sliders Logic (Brightness & Volume)
    setupVerticalSliders();

    // 5. Music Player Logic (Tasker Media Control Integration)
    const qsMediaButtons = drawer.querySelectorAll(
      ".qs-media-controls .media_button",
    );
    qsMediaButtons.forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const command = btn.getAttribute("command");
        if (command) {
          try {
            const fetchFn =
              typeof window.fetchGetText === "function"
                ? window.fetchGetText
                : async (url) => {
                    const r = await fetch(url);
                    return await r.text();
                  };
            const apiUrl =
              typeof window.getApiUrl === "function"
                ? window.getApiUrl(`/mediacontrol?command=${command}`)
                : `/mediacontrol?command=${command}`;
            await fetchFn(apiUrl);
          } catch (err) {
            console.error(
              `Error sending media control command "${command}":`,
              err,
            );
          }
        }
      });
    });

    // 6. Clear All Notifications Action
    const clearAllBtn = drawer.querySelector(".clear-all");
    if (clearAllBtn) {
      clearAllBtn.addEventListener("click", () => {
        const cards = drawer.querySelectorAll(".notif-card");
        if (cards.length === 0) return;
        cards.forEach((card, index) => {
          setTimeout(() => {
            card.style.opacity = "0";
            card.style.transform = "scale(0.8) translateY(-20px)";
            setTimeout(() => {
              card.remove();
              const remaining = drawer.querySelectorAll(".notif-card");
              if (remaining.length === 0) {
                window.renderNotifications([]);
              }
            }, 300);
          }, index * 80);
        });
      });
    }
  }

  function setupVerticalSliders() {
    if (!drawer) return;
    const bCard = drawer.querySelector("#v-slider-brightness-card");
    const vCard = drawer.querySelector("#v-slider-volume-card");
    const bFill = drawer.querySelector("#fill-brightness");
    const vFill = drawer.querySelector("#fill-volume");

    function bindCardSlider(card, fill, defaultVal, isBrightness) {
      if (!card || !fill) return;

      let activeDrag = false;
      let initialVal = parseInt(card.getAttribute("data-value")) || defaultVal;

      function handleSliderPos(clientY) {
        const rect = card.getBoundingClientRect();
        const relativeY = clientY - rect.top;
        let ratio = 1 - relativeY / rect.height;
        ratio = Math.max(0, Math.min(1, ratio));
        const percentage = Math.round(ratio * 100);

        fill.style.height = `${percentage}%`;
        card.setAttribute("data-value", percentage);

        if (isBrightness) {
          const screenBg = document.querySelector(".screen-bg");
          if (screenBg) {
            screenBg.style.filter = `brightness(${0.3 + (percentage / 100) * 0.7})`;
          }
        }
      }

      card.addEventListener("mousedown", (e) => {
        activeDrag = true;
        handleSliderPos(e.clientY);
      });

      window.addEventListener("mousemove", (e) => {
        if (activeDrag) handleSliderPos(e.clientY);
      });

      window.addEventListener("mouseup", () => {
        activeDrag = false;
      });

      card.addEventListener(
        "touchstart",
        (e) => {
          activeDrag = true;
          handleSliderPos(e.touches[0].clientY);
        },
        { passive: true },
      );

      window.addEventListener(
        "touchmove",
        (e) => {
          if (activeDrag) handleSliderPos(e.touches[0].clientY);
        },
        { passive: true },
      );

      window.addEventListener("touchend", () => {
        activeDrag = false;
      });

      fill.style.height = `${initialVal}%`;
      if (isBrightness) {
        const screenBg = document.querySelector(".screen-bg");
        if (screenBg) {
          screenBg.style.filter = `brightness(${0.3 + (initialVal / 100) * 0.7})`;
        }
      }
    }

    bindCardSlider(bCard, bFill, 85, true);
    bindCardSlider(vCard, vFill, 60, false);
  }

  // Render notifications dynamically into the drawer list
  window.renderNotifications = function (notificationsArray) {
    const container = document.querySelector(".drawer-notifications-list");
    if (!container) return;

    if (!Array.isArray(notificationsArray) || notificationsArray.length === 0) {
      container.innerHTML = `
        <div class="no-notifications">
          🔔 No notifications
        </div>`;
      return;
    }

    container.innerHTML = notificationsArray
      .map((notif, index) => {
        const sender = notif.sender || notif.appName || notif.app || "System";
        let time = notif.time || notif.timestamp || "Just now";
        if (
          typeof time === "string" &&
          (time.startsWith("%") || !time.trim())
        ) {
          time = "Just now";
        }
        const title = notif.title || "Notification";
        const message = notif.message || notif.text || notif.body || "";
        const type = (notif.type || notif.category || "system").toLowerCase();

        let bubbleClass = "system-bubble";
        let iconSvg = `<svg viewBox="0 0 24 24"><path fill="white" d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 15h-2v-6h2zm0-8h-2V7h2z"/></svg>`;

        if (
          type.includes("message") ||
          type.includes("chat") ||
          type.includes("whatsapp")
        ) {
          bubbleClass = "message-bubble";
          iconSvg = `<svg viewBox="0 0 24 24"><path fill="white" d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>`;
        } else if (type.includes("calendar") || type.includes("event")) {
          bubbleClass = "calendar-bubble";
          iconSvg = `<svg viewBox="0 0 24 24"><path fill="white" d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z"/></svg>`;
        }

        let iconMarkup = iconSvg;
        if (
          notif.icon &&
          typeof notif.icon === "string" &&
          notif.icon.trim() !== ""
        ) {
          const iconFileName = notif.icon.split("/").pop();
          const iconSrc = `components/notification-panel/notificationIcon/${iconFileName}`;
          iconMarkup = `
            <img src="${iconSrc}" alt="${sender}" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';" />
            <div style="display:none; width:100%; height:100%; align-items:center; justify-content:center;">${iconSvg}</div>
          `;
        }

        return `
          <div class="notif-card" id="notif-card-${index}">
            <div class="notif-icon-bubble ${bubbleClass}">
              ${iconMarkup}
            </div>
            <div class="notif-body">
              <div class="notif-title-row">
                <span class="notif-sender">${sender} &bull; ${time}</span>
                <button class="notif-expand-btn">
                  <svg viewBox="0 0 24 24">
                    <path fill="currentColor" d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z" />
                  </svg>
                </button>
              </div>
              <h4 class="notif-title">${title}</h4>
              <p class="notif-message">${message}</p>
            </div>
          </div>
        `;
      })
      .join("");
  };

  // Polling management for notifications endpoint
  let notificationInterval = null;

  function startNotificationPolling() {
    stopNotificationPolling();
    if (typeof window.getNotify === "function") {
      window.getNotify("all");
    }
    notificationInterval = setInterval(() => {
      if (typeof window.getNotify === "function") {
        window.getNotify("all");
      }
    }, 3000);
  }

  function stopNotificationPolling() {
    if (notificationInterval) {
      clearInterval(notificationInterval);
      notificationInterval = null;
    }
  }

  window.startNotificationPolling = startNotificationPolling;
  window.stopNotificationPolling = stopNotificationPolling;

  // Fetch notifications array from Tasker HTTP Server (/notification?noti=...)
  window.getNotify = async function (name = "all") {
    const controller = new AbortController();
    const signal = controller.signal;

    try {
      const url =
        typeof window.getApiUrl === "function"
          ? window.getApiUrl(`/notification?noti=${encodeURIComponent(name)}`)
          : `/notification?noti=${encodeURIComponent(name)}`;

      const timeoutId = setTimeout(() => {
        controller.abort();
      }, 2500);

      const response = await fetch(url, { signal });
      clearTimeout(timeoutId);

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const rawData = await response.text();
      if (!rawData || !rawData.trim()) {
        window.renderNotifications([]);
        return [];
      }

      let notifications = [];
      try {
        notifications =
          typeof rawData === "string" ? JSON.parse(rawData) : rawData;
      } catch (e) {
        console.warn("Could not parse notification response as JSON:", e);
        notifications = [];
      }

      if (!Array.isArray(notifications)) {
        notifications = notifications ? [notifications] : [];
      }

      window.renderNotifications(notifications);
      return notifications;
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Error fetching notifications:", error);
        window.renderNotifications([]);
      }
      return [];
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initComponent();
    });
  } else {
    initComponent();
  }
})();
