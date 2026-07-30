// File Manager App Module
let currentPath = []; // Track the current path
let currentItems = []; // Track current folder items for client-side sorting
let currentSortBy = "name"; // Track active sort key: 'name', 'date', or 'size'
let currentSortOrder = "asc"; // Track active sort order: 'asc' or 'desc'

// Sequential queue for fetching image thumbnails to prevent overwhelming the Tasker server
const thumbnailQueue = [];
let processingQueue = false;

window.clearThumbnailQueue = () => {
  thumbnailQueue.length = 0;
  processingQueue = false;
};

window.queueThumbnail = (item, imgElement) => {
  thumbnailQueue.push({ item, imgElement });
  window.processThumbnailQueue();
};

window.processThumbnailQueue = async () => {
  if (processingQueue || thumbnailQueue.length === 0) return;
  processingQueue = true;

  const { item, imgElement } = thumbnailQueue.shift();

  try {
    const response = await fetch(
      window.getApiUrl(`/filemanager?sublist=${encodeURIComponent(item)}`),
    );
    if (response.ok) {
      const contentType = response.headers.get("Content-Type");
      if (contentType && contentType.startsWith("image/")) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        imgElement.src = url;
      } else {
        imgElement.src = "/images/file_manager.png";
      }
    } else {
      imgElement.src = "/images/file_manager.png";
    }
  } catch (err) {
    console.error("Failed to load thumbnail for", item, err);
    imgElement.src = "/images/file_manager.png";
  }

  // Small delay to let the Tasker server breathe
  setTimeout(() => {
    processingQueue = false;
    window.processThumbnailQueue();
  }, 150);
};

window.fileManager = () => sendFileManager("mainList");

const sendFileManager = (command) => {
  fetch(window.getApiUrl(`/filemanager?mainlist=${encodeURIComponent(command)}&info=true`))
    .then((response) =>
      response.text().then((text) => {
        if (response.status === 200) {
          const directoriesArray = text.split(",");
          showModal(directoriesArray); // Show the main list
        }
      }),
    )
    .catch((error) => console.error("Error:", error));
};

// Format bytes to human readable sizes
const formatSize = (bytes) => {
  if (bytes === -1 || bytes === undefined) return "";
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
};

// Format timestamps to localized date string
const formatDate = (ms) => {
  if (!ms) return "";
  const date = new Date(ms);
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

// Sort function keeping folders at the top and sorting other files beneath
const sortItems = (items, sortBy, sortOrder) => {
  const folders = items.filter(item => item.type === "folder");
  const files = items.filter(item => item.type === "file");

  const compare = (a, b) => {
    let valA, valB;
    if (sortBy === "name") {
      valA = a.name.toLowerCase();
      valB = b.name.toLowerCase();
      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    } else if (sortBy === "date") {
      valA = a.date;
      valB = b.date;
      return sortOrder === "asc" ? valA - valB : valB - valA;
    } else if (sortBy === "size") {
      valA = a.size;
      valB = b.size;
      return sortOrder === "asc" ? valA - valB : valB - valA;
    }
    return 0;
  };

  folders.sort(compare);
  files.sort(compare);

  return folders.concat(files);
};

// Render sorted currentItems inside the modal view
const renderItemsView = () => {
  const modalText = document.getElementById("modalText");
  modalText.innerHTML = "";

  // Get sorted list of currentItems
  const sortedItems = sortItems(currentItems, currentSortBy, currentSortOrder);

  // 1. Create header with Segmented Sort controls
  const header = document.createElement("div");
  header.className = "filemanager-header";

  // Create Segmented Sort controls
  const sortControls = document.createElement("div");
  sortControls.className = "sort-controls";

  const label = document.createElement("span");
  label.className = "sort-label";
  if (currentPath.length > 0) {
    label.textContent = "← Sort:";
    label.classList.add("clickable");
    label.onclick = goBack;
    label.title = "Go Back";
  } else {
    label.textContent = "Sort:";
  }
  sortControls.appendChild(label);

  const options = [
    { key: "name", label: "Name" },
    { key: "date", label: "Date" },
    { key: "size", label: "Size" }
  ];

  options.forEach(opt => {
    const btn = document.createElement("button");
    btn.className = `sort-btn ${currentSortBy === opt.key ? "active" : ""}`;
    btn.onclick = () => {
      if (currentSortBy === opt.key) {
        currentSortOrder = currentSortOrder === "asc" ? "desc" : "asc";
      } else {
        currentSortBy = opt.key;
        currentSortOrder = "asc";
      }
      renderItemsView();
    };
    
    let arrow = "";
    if (currentSortBy === opt.key) {
      arrow = currentSortOrder === "asc" ? " ▲" : " ▼";
    }
    btn.textContent = opt.label + arrow;
    sortControls.appendChild(btn);
  });

  header.appendChild(sortControls);
  modalText.appendChild(header);

  // 2. Create the file rows
  sortedItems.forEach((itemObj) => {
    const item = itemObj.path;
    const row = document.createElement("div");
    row.className = "file-row";
    row.onclick = (e) => subItems(item, row);

    // Extract file name and extension
    const parts = item.split("/");
    const fileName = parts[parts.length - 1];
    const displayText = item.replace(/^\/storage\/emulated\/0\//, "");

    const lastDot = fileName.lastIndexOf(".");
    const ext =
      lastDot === -1 || lastDot === 0
        ? ""
        : fileName.substring(lastDot + 1).toLowerCase();

    // Create thumbnail container
    const thumb = document.createElement("div");
    thumb.className = "file-thumbnail";

    const isImage = [
      "jpg",
      "jpeg",
      "png",
      "gif",
      "webp",
      "bmp",
      "svg",
    ].includes(ext);

    if (isImage) {
      const img = document.createElement("img");
      img.src = "/images/file_manager.png";
      img.alt = ext;
      img.loading = "lazy";
      thumb.appendChild(img);
      window.queueThumbnail(item, img);
    } else if (itemObj.type === "folder") {
      thumb.textContent = "📁";
      thumb.style.fontSize = "16px";
    } else {
      thumb.textContent = ext.substring(0, 4);
      const colors = {
        pdf: "#ff4500",
        zip: "#007aff",
        rar: "#007aff",
        mp3: "#ff9500",
        wav: "#ff9500",
        mp4: "#4cd964",
        mkv: "#4cd964",
        apk: "#5ac8fa",
        txt: "#8e8e93",
      };
      if (colors[ext]) {
        thumb.style.backgroundColor = colors[ext];
        thumb.style.color = "#fff";
        thumb.style.borderColor = "transparent";
      }
    }

    const info = document.createElement("div");
    info.className = "file-info";

    const nameSpan = document.createElement("span");
    nameSpan.className = "file-name";
    nameSpan.textContent = fileName || displayText;
    nameSpan.title = displayText;
    info.appendChild(nameSpan);

    // Metadata span (size & modification date)
    const metaSpan = document.createElement("span");
    metaSpan.className = "file-meta";
    
    let metaText = "";
    if (itemObj.type === "file" && itemObj.size !== -1) {
      metaText += formatSize(itemObj.size);
    }
    if (itemObj.date) {
      if (metaText) metaText += " • ";
      metaText += formatDate(itemObj.date);
    }
    
    if (metaText) {
      metaSpan.textContent = metaText;
      info.appendChild(metaSpan);
    }

    row.appendChild(thumb);
    row.appendChild(info);
    modalText.appendChild(row);
  });
};

const showModal = (directoriesArray) => {
  const modal = document.getElementById("responseModal");

  // Clear previous queue and content
  window.clearThumbnailQueue();

  // Parse directoriesArray into currentItems
  currentItems = [];
  directoriesArray.forEach((rawItem) => {
    if (!rawItem.trim()) return;
    
    const parts = rawItem.split("|");
    const path = parts[0];
    const size = parts[1] ? parseInt(parts[1], 10) : -1;
    const date = parts[2] ? parseInt(parts[2], 10) : 0;
    
    let type = parts[3] || "";
    if (!type) {
      // Guess type fallback
      const fileName = path.split("/").pop();
      type = fileName.includes(".") ? "file" : "folder";
    }
    
    currentItems.push({
      path: path,
      size: size,
      date: date,
      type: type,
      name: path.split("/").pop() || path
    });
  });

  renderItemsView();
  modal.style.display = "block";
};

// Get sub-items
const subItems = (item, element) => {
  if (element && element.classList.contains("downloading")) return;

  currentPath.push(item); // Add the current item to the path

  if (element) {
    element.classList.add("downloading");
    element.style.pointerEvents = "none";
  }

  fetch(window.getApiUrl(`/filemanager?sublist=${encodeURIComponent(item)}&info=true`))
    .then(async (response) => {
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      // Check if the response is a file by looking at the Content-Type header
      const contentType = response.headers.get("Content-Type");
      if (contentType && !contentType.includes("text/plain")) {
        // It's a file, so initiate download with progress tracking
        const contentLength = response.headers.get("content-length");
        const total = contentLength ? parseInt(contentLength, 10) : 0;
        const reader = response.body.getReader();
        const chunks = [];
        let received = 0;

        const nameEl = element ? element.querySelector(".file-name") : null;
        const originalText = nameEl
          ? nameEl.textContent
          : item.split("/").pop();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.length;

          if (total > 0 && nameEl) {
            const percentage = Math.round((received / total) * 100);
            nameEl.textContent = `${originalText} (Downloading: ${percentage}%)`;
            element.style.background = `linear-gradient(90deg, rgba(0, 122, 255, 0.15) 0%, rgba(0, 122, 255, 0.15) ${percentage}%, transparent ${percentage}%, transparent 100%)`;
          } else if (nameEl) {
            const mbReceived = (received / 1024 / 1024).toFixed(1);
            nameEl.textContent = `${originalText} (Downloading: ${mbReceived}MB)`;
          }
        }

        // Restore element original state
        if (nameEl) {
          nameEl.textContent = originalText;
        }
        if (element) {
          element.style.background = "";
          element.classList.remove("downloading");
          element.style.pointerEvents = "auto";
        }

        const blob = new Blob(chunks);
        const url = window.URL.createObjectURL(blob);
        const fileName = item.split("/").pop();
        const isImage =
          (contentType && contentType.startsWith("image/")) ||
          /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(fileName);

        if (isImage) {
          window.showImagePreview(url, fileName, {
            size: blob.size,
            path: item,
            type: blob.type,
          });
        } else {
          const a = document.createElement("a");
          a.style.display = "none";
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        }
        currentPath.pop(); // Remove the file from the path
      } else {
        if (element) {
          element.classList.remove("downloading");
          element.style.pointerEvents = "auto";
        }
        // It's a directory listing, parse and show in modal
        return response.text().then((text) => {
          const subDirectoriesArray = text.split(",");
          showModal(subDirectoriesArray);
        });
      }
    })
    .catch((error) => {
      console.error("Error:", error);
      if (element) {
        element.style.background = "";
        element.classList.remove("downloading");
        element.style.pointerEvents = "auto";
      }
      currentPath.pop(); // Remove the item from the path if there was an error
    });
};

// Go back to the previous folder
const goBack = () => {
  currentPath.pop(); // Remove the last item from the path
  const previousPath =
    currentPath.length > 0 ? currentPath[currentPath.length - 1] : "mainList";

  if (currentPath.length > 0) {
    subItems(previousPath); // Go to the previous folder
  } else {
    fileManager(); // Go back to the main list
  }
};

window.closeModal = () => {
  const modal = document.getElementById("responseModal");
  if (modal) modal.style.display = "none";
  window.clearThumbnailQueue();
};
