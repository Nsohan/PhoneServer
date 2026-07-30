// Tools & File Sharing Logic

// Event bindings for Textareas
document.addEventListener("DOMContentLoaded", () => {
  // Since elements are loaded dynamically, we check and bind them after injection
  // To support dynamic reload, we use a setup function called after injection.
});

// Setup function called by page loader
window.setupToolsPage = () => {
  const writeTextElement = document.querySelector("#text");
  if (writeTextElement) {
    writeTextElement.onkeydown = (e) => {
      if (e.keyCode != 13) return;
      sendWrite(writeTextElement.value);
    };
    writeTextElement.onkeyup = (e) => {
      if (e.keyCode != 13) return;
      writeTextElement.value = "";
    };
  }

  const sayTextElement = document.querySelector("#saytext");
  if (sayTextElement) {
    sayTextElement.onkeydown = (e) => {
      if (e.keyCode != 13) return;
      sendWriteToSay(sayTextElement.value);
    };
    sayTextElement.onkeyup = (e) => {
      if (e.keyCode != 13) return;
      sayTextElement.value = "";
    };
  }

  const ClipTextElement = document.querySelector("#ClipText");
  if (ClipTextElement) {
    ClipTextElement.onkeydown = (e) => {
      if (e.keyCode != 13) return;
      sendClipText(ClipTextElement.value);
    };
    ClipTextElement.onkeyup = (e) => {
      if (e.keyCode != 13) return;
      ClipTextElement.value = "";
    };
  }

  const runTextElement = document.querySelector("#runtext");
  if (runTextElement) {
    runTextElement.onkeydown = (e) => {
      if (e.keyCode != 13) return;
      sendRun(runTextElement.value);
    };
    runTextElement.onkeyup = (e) => {
      if (e.keyCode != 13) return;
      runTextElement.value = "";
    };
  }

  // Setup drag drop events
  const dropZone = document.getElementById("drop-zone");
  const fileInput = document.getElementById("file_open");

  if (dropZone && fileInput) {
    ["dragenter", "dragover", "dragleave", "drop"].forEach((eventName) => {
      dropZone.addEventListener(eventName, preventDefaults, false);
    });

    ["dragenter", "dragover"].forEach((eventName) => {
      dropZone.addEventListener(
        eventName,
        () => dropZone.classList.add("dragover"),
        false
      );
    });

    ["dragleave", "drop"].forEach((eventName) => {
      dropZone.addEventListener(
        eventName,
        () => dropZone.classList.remove("dragover"),
        false
      );
    });

    dropZone.addEventListener("drop", handleDrop, false);
  }
};

const sendWrite = (command) =>
  fetch(window.getApiUrl(`/command?write=${encodeURIComponent(command)}`));

const sendWriteToSay = (command) =>
  fetch(window.getApiUrl(`/command?saytext=${encodeURIComponent(command)}`));

const sendClipText = (command) =>
  fetch(window.getApiUrl(`/command?clip=${encodeURIComponent(command)}`));

const sendRun = (command) =>
  fetch(window.getApiUrl(`/command?run=${encodeURIComponent(command)}`));

// Drag drop helpers
function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

function handleDrop(e) {
  const fileInput = document.getElementById("file_open");
  if (!fileInput) return;
  const dt = e.dataTransfer;
  const files = dt.files;
  fileInput.files = files;
  updateFileLabel();
}

// Global functions for inline HTML event handlers
window.updateFileLabel = () => {
  const fileInput = document.getElementById("file_open");
  const uploadStatus = document.getElementById("uploadStatus");
  if (fileInput && uploadStatus) {
    const fileCount = fileInput.files.length;
    uploadStatus.textContent = fileCount + " item(s) selected";
  }
};

let totalUploaded = 0;

function uploadFile(file, index, totalSize) {
  return new Promise(async (resolve) => {
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", window.getApiUrl("/files"), true);

    xhr.setRequestHeader("X-Total-Size", totalSize.toString());
    xhr.setRequestHeader("X-File-Name", file.name);

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        const progress = (event.loaded / event.total) * 100;
        const progressBar = document.getElementById("progress-bar");
        const progressText = document.getElementById("progress-text");

        if (progressBar) progressBar.style.width = progress + "%";
        if (progressText) {
          progressText.textContent = `${(event.loaded / 1024 / 1024).toFixed(
            2
          )}MB / ${(event.total / 1024 / 1024).toFixed(2)}MB`;
        }
      }
    });

    xhr.onload = () => {
      if (xhr.status === 200) {
        totalUploaded += file.size;
        resolve();
      }
    };

    xhr.onerror = (error) => {
      console.error(
        `An error occurred while uploading file "${file.name}":`,
        error
      );
      resolve();
    };

    xhr.send(formData);
  });
}

window.uploadFiles = async () => {
  const fileInput = document.getElementById("file_open");
  const uploadStatus = document.getElementById("uploadStatus");
  const progressBarContainer = document.getElementById(
    "progress-bar-container"
  );

  if (!fileInput || !uploadStatus || !progressBarContainer) return;

  if (fileInput.files.length === 0) {
    uploadStatus.innerHTML = "Please select one or more files.";
    return;
  }
  progressBarContainer.style.display = "block";

  const filesArray = Array.from(fileInput.files);
  const totalSize = filesArray.reduce((acc, file) => acc + file.size, 0);

  let uploadedCount = 0;

  for (let i = 0; i < filesArray.length; i++) {
    const file = filesArray[i];
    uploadStatus.innerHTML = `(${i + 1}-${filesArray.length}) Uploading "${
      file.name
    }"...<br>`;

    await uploadFile(file, i, totalSize);
    uploadedCount++;
  }

  uploadStatus.innerHTML = `(${uploadedCount}-${filesArray.length}) All files uploaded successfully`;
  progressBarContainer.style.display = "none";
};

// Receive files helpers
const sendReceiveReq = (command) =>
  fetch(window.getApiUrl(`/filereq?filereq=${encodeURIComponent(command)}`));

window.receiveFiles = () => {
  const statusMessage = document.getElementById("statusMessage");
  const downloadLink = document.getElementById("downloadLink");
  const fileReqBtn = document.getElementById("fileReqBtn");
  const fileReqContainer = document.getElementById("fileReq");

  if (!statusMessage || !downloadLink || !fileReqBtn) return;

  statusMessage.style.display = "block";
  statusMessage.textContent = "Request sent. Please wait";
  fileReqBtn.disabled = true;

  const downloadNextFile = () => {
    sendReceiveReq("sendFile")
      .then(async (response) => {
        if (response.status === 201 || response.status === 200) {
          const contentDisposition = response.headers.get("Content-Disposition");
          const filenameMatch = contentDisposition ? contentDisposition.match(/filename="(.+)"/) : null;

          if (filenameMatch && filenameMatch[1]) {
            const filename = filenameMatch[1];
            
            const contentLength = response.headers.get("content-length");
            const total = contentLength ? parseInt(contentLength, 10) : 0;
            const reader = response.body.getReader();
            const chunks = [];
            let received = 0;

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              chunks.push(value);
              received += value.length;

              if (total > 0) {
                const percentage = Math.round((received / total) * 100);
                statusMessage.textContent = `Downloading: ${filename}`;
                fileReqBtn.textContent = `${percentage}% downloading`;
                fileReqBtn.style.background = `linear-gradient(90deg, #FFC107 0%, #FFC107 ${percentage}%, #007AFF ${percentage}%, #007AFF 100%)`;
                fileReqBtn.style.color = "#000";
                if (fileReqContainer) {
                  fileReqContainer.style.background = `linear-gradient(90deg, rgba(255, 193, 7, 0.3) 0%, rgba(255, 193, 7, 0.3) ${percentage}%, rgba(255, 255, 255, 0.05) ${percentage}%, rgba(255, 255, 255, 0.05) 100%)`;
                }
              } else {
                const mbReceived = (received / 1024 / 1024).toFixed(1);
                statusMessage.textContent = `Downloading: ${filename}`;
                fileReqBtn.textContent = `${mbReceived}MB downloading`;
              }
            }

            const blob = new Blob(chunks);
            const blobUrl = window.URL.createObjectURL(blob);
            downloadLink.href = blobUrl;
            downloadLink.style.display = "block";
            downloadLink.setAttribute("download", filename);
            downloadLink.click();

            if (response.status === 200) {
              statusMessage.textContent = "All files downloaded successfully";
              
              // Reset state
              fileReqBtn.disabled = false;
              fileReqBtn.textContent = "File Request";
              fileReqBtn.style.background = "";
              fileReqBtn.style.color = "";
              if (fileReqContainer) fileReqContainer.style.background = "";
            } else {
              fileReqBtn.style.background = "";
              if (fileReqContainer) fileReqContainer.style.background = "";
              downloadNextFile();
            }
          } else {
            statusMessage.textContent = "Filename not found in the response";
            fileReqBtn.disabled = false;
            fileReqBtn.textContent = "File Request";
            fileReqBtn.style.background = "";
            fileReqBtn.style.color = "";
            if (fileReqContainer) fileReqContainer.style.background = "";
            throw new Error("Filename not found in the response");
          }
        } else {
          statusMessage.textContent = "Unexpected response status: " + response.status;
          fileReqBtn.disabled = false;
          fileReqBtn.textContent = "File Request";
          fileReqBtn.style.background = "";
          fileReqBtn.style.color = "";
          if (fileReqContainer) fileReqContainer.style.background = "";
          throw new Error("Unexpected response: " + response.status);
        }
      })
      .catch((error) => {
        console.error("Error receiving file:", error);
        statusMessage.textContent = "Download failed: " + error.message;
        fileReqBtn.disabled = false;
        fileReqBtn.textContent = "File Request";
        fileReqBtn.style.background = "";
        fileReqBtn.style.color = "";
        if (fileReqContainer) fileReqContainer.style.background = "";
      });
  };

  downloadNextFile();
};

window.fileManagerV2 = () => {
  let currentUrl = window.location.hostname;
  let newUrl = `http://${currentUrl}:8002`;
  window.open(newUrl, "_blank");
};
