// Image Preview Lightbox Module
let currentRotation = 0;

window.showImagePreview = (imageUrl, fileName, fileDetails = {}) => {
  const modal = document.getElementById("imagePreviewModal");
  const img = document.getElementById("previewImage");
  const filenameEl = document.getElementById("previewFilename");
  const downloadBtn = document.getElementById("previewDownloadBtn");

  if (!modal || !img || !filenameEl || !downloadBtn) return;

  // Reset rotation and details sheet state
  currentRotation = 0;
  img.style.transform = "rotate(0deg) scale(1)";
  window.closeDetailsSheet();

  img.src = imageUrl;
  filenameEl.textContent = fileName;
  downloadBtn.href = imageUrl;
  downloadBtn.setAttribute("download", fileName);

  // Populate basic details
  document.getElementById("detailName").textContent = fileName;
  
  const displayPath = fileDetails.path 
    ? fileDetails.path.replace(/^\/storage\/emulated\/0\//, "") 
    : "Local storage / " + fileName;
  document.getElementById("detailPath").textContent = displayPath;

  // Format Size
  let sizeText = "Unknown Size";
  if (fileDetails.size) {
    const sizeBytes = fileDetails.size;
    if (sizeBytes < 1024) {
      sizeText = `${sizeBytes} B`;
    } else if (sizeBytes < 1024 * 1024) {
      sizeText = `${(sizeBytes / 1024).toFixed(1)} KB`;
    } else {
      sizeText = `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
    }
  }
  document.getElementById("detailSize").textContent = sizeText;

  // Set MIME Type / format
  document.getElementById("detailType").textContent = fileDetails.type || "image/generic";

  // Calculate dynamic dimensions using offscreen image
  const dimEl = document.getElementById("detailDimensions");
  dimEl.textContent = "Loading...";
  
  const tempImg = new Image();
  tempImg.src = imageUrl;
  tempImg.onload = () => {
    dimEl.textContent = `${tempImg.naturalWidth} x ${tempImg.naturalHeight} px`;
  };
  tempImg.onerror = () => {
    dimEl.textContent = "Unavailable";
  };

  modal.style.display = "flex";
};

window.closeImagePreview = () => {
  const modal = document.getElementById("imagePreviewModal");
  const img = document.getElementById("previewImage");

  window.closeDetailsSheet();

  if (modal) {
    modal.style.display = "none";
  }
  if (img) {
    img.style.transform = "rotate(0deg) scale(1)";
    if (img.src.startsWith("blob:")) {
      window.URL.revokeObjectURL(img.src);
    }
    img.src = "";
  }
};

// Rotation action handler
window.rotateImage = () => {
  const img = document.getElementById("previewImage");
  if (!img) return;

  currentRotation = (currentRotation + 90) % 360;
  
  // Apply visual scaling to prevent clip issues when rotating in limited bounds
  const isRotatedOrtho = currentRotation === 90 || currentRotation === 270;
  if (isRotatedOrtho) {
    const container = img.parentElement;
    const ratio = container.clientHeight / container.clientWidth;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    
    let scale = 1;
    if (imgRatio > 1 && ratio < 1) {
      scale = ratio;
    } else if (imgRatio < 1 && ratio > 1) {
      scale = 1 / ratio;
    }
    scale = Math.max(0.65, Math.min(scale, 0.9));
    img.style.transform = `rotate(${currentRotation}deg) scale(${scale})`;
  } else {
    img.style.transform = `rotate(${currentRotation}deg) scale(1)`;
  }
};

// Details panel toggle helpers
window.toggleDetailsSheet = () => {
  const sheet = document.getElementById("detailsSheet");
  if (sheet) {
    sheet.classList.toggle("show");
  }
};

window.closeDetailsSheet = () => {
  const sheet = document.getElementById("detailsSheet");
  if (sheet) {
    sheet.classList.remove("show");
  }
};

// Header menu toggle helper
window.toggleMoreMenu = () => {
  window.toggleDetailsSheet();
};
