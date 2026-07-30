// Monitor Page Screen Visualization & Timeline History

let screenVisualizationEnabled = false;
let screenVisualizationFormat = "text"; // "text" or "image"
let screenVisualizationInterval = null;
let totalActionsCount = 0;

window.setupMonitorPage = () => {
  const toggleOnOff = document.getElementById("screenVisualizationToggle");
  const toggleFormat = document.getElementById("screenFormatToggle");

  if (toggleOnOff) {
    toggleOnOff.addEventListener("click", handleScreenVisualizationOnOff);
  }

  if (toggleFormat) {
    toggleFormat.addEventListener("click", handleScreenFormatToggle);
  }
};

function handleScreenVisualizationOnOff() {
  const toggleBtn = document.getElementById("screenVisualizationToggle");
  const statusIcon = document.getElementById("vizStatusIcon");
  const statusLabel = document.getElementById("vizStatusLabel");

  if (!toggleBtn || !statusIcon || !statusLabel) return;

  screenVisualizationEnabled = !screenVisualizationEnabled;

  if (screenVisualizationEnabled) {
    toggleBtn.classList.add("active");
    statusIcon.textContent = "✅";
    statusLabel.textContent = "ON";
    startScreenVisualizationUpdates();
  } else {
    toggleBtn.classList.remove("active");
    statusIcon.textContent = "⭕";
    statusLabel.textContent = "OFF";
    stopScreenVisualizationUpdates();
    hideAllVisualizationContainers();
  }
}

function handleScreenFormatToggle() {
  const toggleBtn = document.getElementById("screenFormatToggle");
  const formatIcon = document.getElementById("formatIcon");
  const formatLabel = document.getElementById("formatLabel");

  if (!toggleBtn || !formatIcon || !formatLabel) return;

  if (screenVisualizationFormat === "text") {
    screenVisualizationFormat = "image";
    formatIcon.textContent = "🖼️";
    formatLabel.textContent = "Image";
  } else {
    screenVisualizationFormat = "text";
    formatIcon.textContent = "📊";
    formatLabel.textContent = "Text";
  }

  if (screenVisualizationEnabled) {
    stopScreenVisualizationUpdates();
    startScreenVisualizationUpdates();
  }
}

async function fetchScreenVisualization() {
  const controller = new AbortController();
  const signal = controller.signal;

  try {
    const url = window.getApiUrl(`/screendata?format=${screenVisualizationFormat}`);

    const timeoutId = setTimeout(() => {
      controller.abort();
      console.log("Screen visualization fetch aborted due to timeout");
    }, 2000);

    const response = await fetch(url, { signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Failed to fetch screen visualization (${response.status})`);
    }

    const contentType = response.headers.get("content-type");

    if (
      screenVisualizationFormat === "image" &&
      contentType &&
      contentType.includes("image")
    ) {
      const blob = await response.blob();
      const imageUrl = URL.createObjectURL(blob);
      displayScreenshotView(imageUrl);
    } else if (
      screenVisualizationFormat === "text" &&
      contentType &&
      contentType.includes("json")
    ) {
      const data = await response.json();
      displayTextVisualization(data);
    } else if (
      screenVisualizationFormat === "image" &&
      contentType &&
      contentType.includes("json")
    ) {
      const data = await response.json();
      if (data.screenshot && data.screenshot.data) {
        const imageUrl = `data:image/png;base64,${data.screenshot.data}`;
        displayScreenshotView(imageUrl);
      }
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      console.error("Error fetching screen visualization:", error);
      showVisualizationError(error.message);
    }
  }
}

function displayTextVisualization(data) {
  const container = document.getElementById("screenActivityContainer");
  const screenshotContainer = document.getElementById("screenshotContainer");

  if (!data) return;

  if (screenshotContainer) screenshotContainer.style.display = "none";
  if (container) container.style.display = "block";

  if (data.appName) {
    const appNameEl = document.getElementById("currentAppName");
    const packageEl = document.getElementById("currentPackage");
    if (appNameEl) appNameEl.textContent = data.appName || "Unknown App";
    if (packageEl) packageEl.textContent = data.packageName || "-";
  }

  if (data.actionType) {
    const actionIcon = document.getElementById("actionIcon");
    const actionText = document.getElementById("actionText");

    if (actionIcon) {
      const iconMap = {
        click: "👆",
        long_press: "⏱️",
        swipe_up: "⬆️",
        swipe_down: "⬇️",
        swipe_left: "⬅️",
        swipe_right: "➡️",
        scroll: "🔜",
        text_input: "⌨️",
        focus: "🎯",
        content_change: "🔄",
        gesture: "✋",
        touch: "👇",
        text_selection: "📝",
        unknown: "❓",
      };
      actionIcon.textContent = iconMap[data.actionType] || iconMap.unknown;
    }

    if (actionText) {
      let displayText = data.actionType.replace(/_/g, " ");
      if (data.actionType === "content_change") displayText = "Screen Updated";
      actionText.textContent = displayText;

      const actionDisplay = document.querySelector(".action-display");
      if (actionDisplay) {
        actionDisplay.style.animation = "none";
        void actionDisplay.offsetWidth;
        actionDisplay.style.animation = "";
      }
    }
  }

  if (data.allChildText && Array.isArray(data.allChildText)) {
    const textList = document.getElementById("screenTextList");
    const textCount = document.getElementById("textCount");

    const validTexts = data.allChildText
      .filter((text) => text && text.trim().length > 0)
      .slice(0, 10);

    if (textList) {
      if (validTexts.length > 0) {
        textList.innerHTML = validTexts
          .map(
            (text) =>
              `<p title="${text}">${text.substring(0, 50)}${
                text.length > 50 ? "..." : ""
              }</p>`
          )
          .join("");
      } else {
        textList.innerHTML = '<p class="no-data">No text captured</p>';
      }
    }

    if (textCount) {
      textCount.textContent = `${validTexts.length} items`;
    }
  }

  if (data.actionType) {
    addToTimeline(data);
  }

  totalActionsCount++;
  const totalActionsEl = document.getElementById("totalActions");
  if (totalActionsEl) {
    totalActionsEl.textContent = totalActionsCount;
  }

  const now = new Date();
  const timeString = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const lastUpdateEl = document.getElementById("lastUpdate");
  if (lastUpdateEl) {
    lastUpdateEl.textContent = timeString;
  }
}

function displayScreenshotView(imageUrl) {
  const screenshotContainer = document.getElementById("screenshotContainer");
  const container = document.getElementById("screenActivityContainer");
  const screenshotImage = document.getElementById("screenshotImage");
  const screenshotLoading = document.getElementById("screenshotLoading");

  if (!screenshotContainer || !screenshotImage) return;

  if (container) container.style.display = "none";
  screenshotContainer.style.display = "flex";

  if (screenshotLoading) screenshotLoading.style.display = "none";

  screenshotImage.src = imageUrl;
}

function showVisualizationError(errorMessage) {
  console.error("Screen Visualization Error:", errorMessage);
}

function hideAllVisualizationContainers() {
  const container = document.getElementById("screenActivityContainer");
  const screenshotContainer = document.getElementById("screenshotContainer");

  if (container) container.style.display = "none";
  if (screenshotContainer) screenshotContainer.style.display = "none";
}

function startScreenVisualizationUpdates() {
  fetchScreenVisualization();
  screenVisualizationInterval = setInterval(fetchScreenVisualization, 1500);
}

function stopScreenVisualizationUpdates() {
  if (screenVisualizationInterval) {
    clearInterval(screenVisualizationInterval);
    screenVisualizationInterval = null;
  }
}

function addToTimeline(data) {
  const timelineList = document.getElementById("timelineList");
  if (!timelineList) return;

  const noData = timelineList.querySelector(".no-data");
  if (noData) {
    noData.remove();
  }

  const item = document.createElement("div");
  item.className = "timeline-item";

  const now = new Date();
  const timeString = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const appName = data.appName || "Unknown App";
  const desc = data.packageName ? `${appName} (${data.packageName})` : appName;

  item.innerHTML = `
    <span class="timeline-time">${timeString}</span>
    <span class="timeline-action">${data.actionType || 'action'}</span>
    <span class="timeline-desc">${desc}</span>
  `;

  timelineList.insertBefore(item, timelineList.firstChild);

  while (timelineList.children.length > 20) {
    timelineList.lastChild.remove();
  }
}

window.clearTimeline = () => {
  const timelineList = document.getElementById("timelineList");
  if (timelineList) {
    timelineList.innerHTML = '<p class="no-data">No activities recorded</p>';
  }
  totalActionsCount = 0;
  const totalActionsEl = document.getElementById("totalActions");
  if (totalActionsEl) {
    totalActionsEl.textContent = 0;
  }
};
