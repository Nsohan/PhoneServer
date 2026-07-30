// Gallery App Module
let galleryPath = [];

window.galleryManager = () => {
  galleryPath = [];
  sendGalleryManager("mainList");
};

const sendGalleryManager = (command) => {
  fetch(window.getApiUrl(`/filemanager?mainlist=${encodeURIComponent(command)}`))
    .then((response) =>
      response.text().then((text) => {
        if (response.status === 200) {
          const itemsArray = text.split(",");
          showGalleryModal(itemsArray);
        }
      }),
    )
    .catch((error) => console.error("Error:", error));
};

const showGalleryModal = (itemsArray) => {
  const modal = document.getElementById("galleryModal");
  const galleryText = document.getElementById("galleryText");
  const breadcrumbs = document.getElementById("galleryBreadcrumbs");
  const searchInput = document.getElementById("gallerySearchInput");

  // Reset search filter
  if (searchInput) searchInput.value = "";

  // Clear previous queue and content
  window.clearThumbnailQueue();
  galleryText.innerHTML = "";

  // Update path breadcrumb indicator
  if (breadcrumbs) {
    if (galleryPath.length > 0) {
      const currentLoc = galleryPath[galleryPath.length - 1];
      const displayPath = currentLoc.replace(/^\/storage\/emulated\/0\//, "");
      breadcrumbs.textContent = `Home / ${displayPath}`;
      breadcrumbs.style.display = "block";
    } else {
      breadcrumbs.style.display = "none";
    }
  }

  // Create a back button card if we are inside a folder
  if (galleryPath.length > 0) {
    const backCard = document.createElement("div");
    backCard.className = "gallery-card folder-card back-card";
    backCard.innerHTML = `
      <div class="gallery-card-overlay">
        <div class="gallery-card-title">Back</div>
        <div class="gallery-card-count">Previous directory</div>
      </div>
    `;
    backCard.onclick = goGalleryBack;
    galleryText.appendChild(backCard);
  }

  // Render folders and images
  itemsArray.forEach((item) => {
    if (!item.trim()) return;

    const parts = item.split("/");
    const fileName = parts[parts.length - 1];

    const lastDot = fileName.lastIndexOf(".");
    const ext =
      lastDot === -1 || lastDot === 0
        ? ""
        : fileName.substring(lastDot + 1).toLowerCase();

    const isImage = [
      "jpg",
      "jpeg",
      "png",
      "gif",
      "webp",
      "bmp",
      "svg",
    ].includes(ext);
    const isFolder = ext === "";

    if (isFolder) {
      const card = document.createElement("div");
      card.className = "gallery-card folder-card";

      // Mock items count for realistic Samsung Gallery visual details
      const mockCount = Math.floor(Math.random() * 90) + 10;

      const thumbImg = document.createElement("img");
      thumbImg.className = "folder-thumb-img";
      thumbImg.src = "/images/file_manager.png"; // Placeholder until the real photo loads (or if the folder has none)
      thumbImg.alt = fileName;
      thumbImg.loading = "lazy";
      card.appendChild(thumbImg);

      const overlay = document.createElement("div");
      overlay.className = "gallery-card-overlay";
      overlay.innerHTML = `
        <div class="gallery-card-title">${fileName}</div>
        <div class="gallery-card-count">${mockCount} items</div>
      `;
      card.appendChild(overlay);

      card.onclick = () => navigateGallery(item);
      galleryText.appendChild(card);

      // Look inside every folder for its first image, then load it as the thumbnail
      loadFolderThumbnail(item, thumbImg);
    } else if (isImage) {
      const card = document.createElement("div");
      card.className = "gallery-card image-card";

      const img = document.createElement("img");
      img.src = "/images/file_manager.png"; // Placeholder
      img.alt = fileName;
      img.loading = "lazy";
      card.appendChild(img);

      const overlay = document.createElement("div");
      overlay.className = "gallery-card-overlay";

      const title = document.createElement("div");
      title.className = "gallery-card-title";
      title.textContent = fileName;
      overlay.appendChild(title);

      const count = document.createElement("div");
      count.className = "gallery-card-count";
      count.textContent = ext.toUpperCase();
      overlay.appendChild(count);

      card.appendChild(overlay);

      card.onclick = () => {
        openGalleryImage(item, card);
      };

      galleryText.appendChild(card);
      // Load high-quality thumbnail sequentially
      window.queueThumbnail(item, img);
    }
  });

  modal.style.display = "block";
};

// Looks inside a folder for its first image file, then loads that image
// into the given <img> element using the existing sequential thumbnail queue.
const loadFolderThumbnail = (folderPath, imgElement) => {
  fetch(window.getApiUrl(`/filemanager?sublist=${encodeURIComponent(folderPath)}`))
    .then((response) => response.text())
    .then((text) => {
      const entries = text.split(",");

      const firstImage = entries.find((entry) => {
        if (!entry.trim()) return false;
        const name = entry.split("/").pop();
        const lastDot = name.lastIndexOf(".");
        const ext =
          lastDot === -1 || lastDot === 0
            ? ""
            : name.substring(lastDot + 1).toLowerCase();
        return ["jpg", "jpeg", "png", "gif", "webp", "bmp"].includes(ext);
      });

      if (firstImage) {
        window.queueThumbnail(firstImage, imgElement);
      }
      // If the folder has no images at all (e.g. only subfolders), the placeholder icon stays as-is.
    })
    .catch((error) =>
      console.error("Failed to load folder thumbnail for", folderPath, error),
    );
};

const navigateGallery = (item) => {
  galleryPath.push(item);
  fetch(window.getApiUrl(`/filemanager?sublist=${encodeURIComponent(item)}`))
    .then((response) => response.text())
    .then((text) => {
      const itemsArray = text.split(",");
      showGalleryModal(itemsArray);
    })
    .catch((error) => console.error("Error:", error));
};

const goGalleryBack = () => {
  galleryPath.pop();
  const previousPath =
    galleryPath.length > 0 ? galleryPath[galleryPath.length - 1] : "mainList";

  if (galleryPath.length > 0) {
    fetch(window.getApiUrl(`/filemanager?sublist=${encodeURIComponent(previousPath)}`))
      .then((response) => response.text())
      .then((text) => {
        const itemsArray = text.split(",");
        showGalleryModal(itemsArray);
      })
      .catch((error) => console.error("Error:", error));
  } else {
    window.galleryManager(); // Back to main list
  }
};

window.closeGalleryModal = () => {
  const modal = document.getElementById("galleryModal");
  if (modal) modal.style.display = "none";
  window.clearThumbnailQueue();
};

const openGalleryImage = (item, element) => {
  if (element && element.classList.contains("downloading")) return;

  if (element) {
    element.classList.add("downloading");
    element.style.pointerEvents = "none";
  }

  fetch(window.getApiUrl(`/filemanager?sublist=${encodeURIComponent(item)}`))
    .then(async (response) => {
      if (!response.ok) throw new Error("Network error");

      const contentType = response.headers.get("Content-Type");
      const contentLength = response.headers.get("content-length");
      const total = contentLength ? parseInt(contentLength, 10) : 0;
      const reader = response.body.getReader();
      const chunks = [];
      let received = 0;

      const labelEl = element
        ? element.querySelector(".gallery-card-title")
        : null;
      const subLabelEl = element
        ? element.querySelector(".gallery-card-count")
        : null;
      const originalText = labelEl
        ? labelEl.textContent
        : item.split("/").pop();
      const originalSubText = subLabelEl ? subLabelEl.textContent : "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;

        if (total > 0 && labelEl) {
          const percentage = Math.round((received / total) * 100);
          labelEl.textContent = `Loading...`;
          if (subLabelEl) subLabelEl.textContent = `${percentage}%`;
          element.style.background = `linear-gradient(90deg, rgba(0, 122, 255, 0.25) 0%, rgba(0, 122, 255, 0.25) ${percentage}%, transparent ${percentage}%, transparent 100%)`;
        }
      }

      if (labelEl) labelEl.textContent = originalText;
      if (subLabelEl) subLabelEl.textContent = originalSubText;
      if (element) {
        element.style.background = "";
        element.classList.remove("downloading");
        element.style.pointerEvents = "auto";
      }

      const blob = new Blob(chunks);
      const url = window.URL.createObjectURL(blob);
      const fileName = item.split("/").pop();
      window.showImagePreview(url, fileName, {
        size: blob.size,
        path: item,
        type: blob.type,
      });
    })
    .catch((error) => {
      console.error(error);
      if (element) {
        element.style.background = "";
        element.classList.remove("downloading");
        element.style.pointerEvents = "auto";
      }
    });
};

// Search filtering feature
window.filterGalleryFolders = () => {
  const query = document
    .getElementById("gallerySearchInput")
    .value.trim()
    .toLowerCase();
  const cards = document.querySelectorAll("#galleryText .gallery-card");

  cards.forEach((card) => {
    if (card.classList.contains("back-card")) return;

    const titleEl = card.querySelector(".gallery-card-title");
    if (titleEl) {
      const titleText = titleEl.textContent.toLowerCase();
      if (titleText.includes(query)) {
        card.style.display = "";
      } else {
        card.style.display = "none";
      }
    }
  });
};
