// Dashboard Page Script (handles Shared Files panel)
let sharedFilesData = [];

// Shared Files Functions
window.displaySharedFiles = (files) => {
  const sharedFilesSection = document.getElementById("sharedFilesSection");
  const filesList = document.getElementById("filesList");
  const sharedFilesTitle = document.querySelector(".shared-files-title");

  if (!sharedFilesSection || !filesList || !sharedFilesTitle) return;

  // Store the files data globally for "Download All Files" button
  sharedFilesData = files;

  // Clear existing files
  filesList.innerHTML = "";

  // Update the title with file count
  const totalFiles = files.length;
  const fileText = totalFiles === 1 ? "File" : "Files";
  sharedFilesTitle.textContent = `📱 ${totalFiles} Shared ${fileText} from Device`;

  // Add each file to the list
  files.forEach((filePath, index) => {
    const fileName = filePath.split("/").pop(); // Get filename from path
    const fileItem = document.createElement("div");
    fileItem.className = "file-item";
    fileItem.id = `file-item-${index}`;

    const downloadBtn = document.createElement("button");
    downloadBtn.className = "download-btn";
    downloadBtn.innerHTML = "📥 Download";
    downloadBtn.id = `download-btn-${index}`;
    downloadBtn.onclick = () => downloadSingleFile(filePath, fileName, index);

    fileItem.innerHTML = `
      <div class="file-name" title="${fileName}">${fileName}</div>
    `;
    fileItem.appendChild(downloadBtn);
    filesList.appendChild(fileItem);
  });

  // Show the shared files section
  sharedFilesSection.style.display = "block";
};

window.hideSharedFiles = () => {
  const sharedFilesSection = document.getElementById("sharedFilesSection");
  const sharedFilesTitle = document.querySelector(".shared-files-title");

  if (sharedFilesSection) {
    sharedFilesSection.style.display = "none";
  }

  // Reset the title to default
  if (sharedFilesTitle) {
    sharedFilesTitle.textContent = "📱 Shared Files from Device";
  }
  // Clear the shared files data
  sharedFilesData = [];
};

window.downloadSingleFile = async (filePath, fileName, index) => {
  const downloadBtn = document.getElementById(`download-btn-${index}`);
  const fileItem = document.getElementById(`file-item-${index}`);

  if (!downloadBtn || !fileItem) return;

  const progress = new ProgressBarComponent(downloadBtn, fileItem);

  // Disable button and show downloading state
  downloadBtn.disabled = true;
  downloadBtn.classList.add("downloading");
  fileItem.classList.add("downloading");

  try {
    const response = await fetch(
      window.getApiUrl(`/rs_files?path=${encodeURIComponent(filePath)}`)
    );

    if (!response.ok) {
      throw new Error(`Failed to download ${fileName}`);
    }

    // Get the total file size from headers
    const contentLength = response.headers.get("content-length");
    const total = contentLength ? parseInt(contentLength, 10) : 0;

    // Create a reader from the response body
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      chunks.push(value);
      received += value.length;

      // Update progress
      if (total > 0) {
        const percentage = Math.round((received / total) * 100);
        progress.update(percentage);
      } else {
        const mbReceived = (received / 1024 / 1024).toFixed(1);
        downloadBtn.innerHTML = `${mbReceived}MB downloading`;
      }
    }

    // Combine all chunks
    const allChunks = new Uint8Array(received);
    let position = 0;
    for (const chunk of chunks) {
      allChunks.set(chunk, position);
      position += chunk.length;
    }

    // Create blob and download
    const blob = new Blob([allChunks]);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.style.display = "none";
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);

    // Show completion state
    showDownloadCompleted(downloadBtn, fileItem, progress);
  } catch (error) {
    console.error("Error downloading file:", error);
    showDownloadError(downloadBtn, fileItem, fileName, progress);
  }
};

const showDownloadCompleted = (downloadBtn, fileItem, progress) => {
  downloadBtn.innerHTML = "✅ Completed";
  downloadBtn.classList.remove("downloading");
  downloadBtn.classList.add("completed");
  fileItem.classList.remove("downloading");
  fileItem.classList.add("completed");

  downloadBtn.style.background = "#4CAF50";
  downloadBtn.style.color = "#fff";
  fileItem.style.background =
    "linear-gradient(90deg, rgba(76, 175, 80, 0.4) 0%, rgba(76, 175, 80, 0.4) 100%)";

  setTimeout(() => {
    downloadBtn.classList.remove("completed");
    downloadBtn.disabled = false;
    fileItem.classList.remove("completed");
    if (progress) {
      progress.reset();
    } else {
      downloadBtn.innerHTML = "📥 Download";
      downloadBtn.style.background = "#007AFF";
      fileItem.style.background = "rgba(255, 255, 255, 0.05)";
    }
  }, 2000);
};

const showDownloadError = (downloadBtn, fileItem, fileName, progress) => {
  downloadBtn.innerHTML = "❌ Error";
  downloadBtn.style.background = "#f44336";
  downloadBtn.style.color = "#fff";
  fileItem.style.background =
    "linear-gradient(90deg, rgba(244, 67, 54, 0.3) 0%, rgba(244, 67, 54, 0.3) 100%)";

  setTimeout(() => {
    downloadBtn.classList.remove("downloading");
    downloadBtn.disabled = false;
    fileItem.classList.remove("downloading");
    if (progress) {
      progress.reset();
    } else {
      downloadBtn.innerHTML = "📥 Download";
      downloadBtn.style.background = "#007AFF";
      fileItem.style.background = "rgba(255, 255, 255, 0.05)";
    }
  }, 3000);
};

window.downloadAllFiles = async () => {
  const downloadStatus = document.getElementById("downloadStatus");
  if (!downloadStatus) return;

  downloadStatus.style.display = "block";
  downloadStatus.textContent = "Downloading all files...";

  const totalFiles = sharedFilesData.length;
  let successCount = 0;

  for (let i = 0; i < sharedFilesData.length; i++) {
    const filePath = sharedFilesData[i];
    const fileName = filePath.split("/").pop();

    try {
      const response = await fetch(
        window.getApiUrl(`/rs_files?path=${encodeURIComponent(filePath)}`)
      );

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.style.display = "none";
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        successCount++;
        downloadStatus.textContent = `Downloading... (${successCount}/${totalFiles})`;

        await new Promise((resolve) => setTimeout(resolve, 500));
      } else {
        console.error(`Failed to download ${fileName}`);
      }
    } catch (error) {
      console.error(`Error downloading ${fileName}:`, error);
    }
  }

  downloadStatus.textContent = `✅ Downloaded ${successCount}/${totalFiles} files`;

  setTimeout(() => {
    downloadStatus.style.display = "none";
  }, 5000);
};
