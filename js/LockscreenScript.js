const fetchGetText = async (url) => {
  const finalUrl = typeof window.getApiUrl === "function" ? window.getApiUrl(url) : url;
  const result = await fetch(finalUrl);
  return await result.text();
};

//clock
function updateClock() {
  const now = new Date();
  const timeElement = document.querySelector(".clock .time");
  const dateElement = document.querySelector(".clock .date");

  // Format time in 12-hour format
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12' ${ampm}
  const timeString = `${hours}:${minutes}`;
  timeElement.textContent = timeString;

  // Format date
  const options = { weekday: "long", month: "long", day: "numeric" };
  const dateString = now.toLocaleDateString(undefined, options);
  dateElement.textContent = dateString;
}
// Update clock immediately and then every second
updateClock();
setInterval(updateClock, 1000);

// Login toggle function
// Login toggle function
async function toggleLogin() {
  var lockScreenFunction = document.getElementById("lockScreenFunction");
  var clock = document.getElementById("clock");
  var loginBtn = document.getElementById("loginBtn");
  var loginContainer = document.getElementById("loginContainer");

  // Check if authToken exists in local storage
  const authToken = localStorage.getItem('TaskerAT');

  if (authToken) {
    try {
      const response = await fetch(window.getApiUrl("/auth"), {
        method: "GET",
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (response.status === 200) {
        // Redirect to home page if authentication is successful
        window.location.href = "index.html";
        return;
      } else {
        // Remove the authToken if authentication fails
        localStorage.removeItem('TaskerAT');
      }
    } catch (error) {
      console.error("Authentication error:", error);
      // Remove the authToken if there's an error during authentication
      localStorage.removeItem('TaskerAT');
    }
  }

  // If no authToken or authentication failed, show login container
  if (loginContainer.classList.contains("show")) {
    // If loginContainer is visible, hide it and show loginBtn
    loginContainer.classList.remove("show");
    setTimeout(function () {
      loginContainer.style.display = "none";
      clock.style.display = "block";
      loginBtn.style.display = "block";
      lockScreenFunction.style.display = "block";
    }, 500); // Wait for the animation to complete before hiding
  } else {
    // If loginContainer is hidden, show it with animation and hide loginBtn
    loginContainer.style.display = "block";
    setTimeout(function () {
      loginContainer.classList.add("show");
    }, 10); // Slight delay to ensure transition runs
    clock.style.display = "none";
    loginBtn.style.display = "none";
    lockScreenFunction.style.display = "none";
  }
  clearInput();
}

// Water Balloon Liquid Animation & Physics Controller
function createLiquidRipple(event, element) {
  const rect = element.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  // Trigger water balloon X-Y squish animation
  element.classList.remove('liquid-press-bounce');
  void element.offsetWidth; // Force reflow
  element.classList.add('liquid-press-bounce');

  // Create clean translucent liquid wave ripple
  const rippleContainer = document.createElement('div');
  rippleContainer.className = 'liquid-ripple-container';

  const mainDrop = document.createElement('div');
  mainDrop.className = 'liquid-drop-main';
  mainDrop.style.left = `${x}px`;
  mainDrop.style.top = `${y}px`;

  rippleContainer.appendChild(mainDrop);
  element.appendChild(rippleContainer);

  setTimeout(() => {
    rippleContainer.remove();
  }, 520);
}

// Bind liquid effect to all numpad and function buttons
document.addEventListener("DOMContentLoaded", () => {
  const initLiquidButtons = () => {
    const buttons = document.querySelectorAll(".numpad-btn, .function-btn");
    buttons.forEach((btn) => {
      btn.removeEventListener("pointerdown", handleBtnPointerDown);
      btn.addEventListener("pointerdown", handleBtnPointerDown);
    });
  };

  function handleBtnPointerDown(e) {
    createLiquidRipple(e, this);
  }

  initLiquidButtons();
});

let passcode = "";

function appendNumber(number) {
  if (passcode.length < 6) {
    passcode += number;
    updateDots();
    if (passcode.length === 6) {
      submitLogin();
    }
  }
}

function updateDots() {
  const dots = document.querySelectorAll(".dot");
  dots.forEach((dot, index) => {
    if (index < passcode.length) {
      dot.classList.add("filled");
    } else {
      dot.classList.remove("filled");
    }
  });
}

function clearInput() {
  passcode = "";
  updateDots();
}

async function submitLogin() {
  const response = await fetch(window.getApiUrl("/login"), {
    method: "POST",
    body: JSON.stringify({ password: passcode }),
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (response.status === 200) {
    const responseText = await response.text();
    localStorage.setItem("TaskerAT", responseText);
    window.location.href = "index.html";
  } else {
    // Handle both 401 and other error cases with shaking animation
    const dotsContainer = document.querySelector(".passcode-dots");
    dotsContainer.classList.add("shake");

    // Remove the shake class after the animation completes
    setTimeout(() => {
      dotsContainer.classList.remove("shake");
    }, 500);

    // Clear input
    clearInput();
  }
}






//get clip write text
const ClipTextElement = document.querySelector("#ClipText");
ClipTextElement.onkeydown = (e) => {
  if (e.keyCode != 13) return;
  sendClipText(ClipTextElement.value);
};
ClipTextElement.onkeyup = (e) => {
  if (e.keyCode != 13) return;
  ClipTextElement.value = "";
};

const sendClipText = (command) =>
  fetch(window.getApiUrl(`/command?clip=${encodeURIComponent(command)}`));

// Create an AbortController instance
let abortController = new AbortController();

// Update clipboard from phone to webpage every 1 second
const updateClipboard = async () => {
  const controller = new AbortController();
  const signal = controller.signal;

  try {
    // Start the fetch request with an AbortController signal
    const responsePromise = fetch(window.getApiUrl("/clipboard"), { signal });

    // Set a timeout to abort the request if it takes longer than 1 second
    const timeoutId = setTimeout(() => {
      controller.abort(); // Abort the fetch request
      console.log("Fetch request aborted due to timeout");
    }, 1000);

    // Await the response from the fetch request
    const response = await responsePromise;

    // Clear the timeout if the request completes successfully
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error("Failed to fetch clipboard data");
    }
    const clip = await response.text();

    if (clip && clip.trim() !== "<!DOCTYPE html>") {
      document.querySelector("#ClipText").value = clip;
    }
  } catch (error) {
    if (error.name === "AbortError") {
      console.warn("Fetch request was aborted");
    } else {
      console.error("Error updating clipboard:", error);
      // You can clear the textarea if you want, or leave it as is
      // document.querySelector("#ClipText").value = "";
    }
  }
};

// Set interval to update clipboard every 1 second
setInterval(updateClipboard, 1000);



//drag drop file

// Drag and drop functionality
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file_open');

// Prevent default drag behaviors
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
  dropZone.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

// Highlight drop zone when item is dragged over it
['dragenter', 'dragover'].forEach(eventName => {
  dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
});

['dragleave', 'drop'].forEach(eventName => {
  dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
});

// Handle dropped files
dropZone.addEventListener('drop', handleDrop, false);

function handleDrop(e) {
  const dt = e.dataTransfer;
  const files = dt.files;

  fileInput.files = files; // Assign files to the file input
  updateFileLabel(); // Update the file label
}

// Update file label function
function updateFileLabel() {
  const fileCount = fileInput.files.length;
  const uploadStatus = document.getElementById('uploadStatus');
  uploadStatus.textContent = fileCount + ' item(s) selected';
}


///send file
let totalUploaded = 0;

function updateFileLabel() {
  const input = document.getElementById("file_open");
  const fileCount = input.files.length;
  const uploadStatus = document.getElementById("uploadStatus");
  uploadStatus.textContent = fileCount + " item(s) selected";
}

function uploadFile(file, index, totalSize) {
  return new Promise(async (resolve) => {
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", window.getApiUrl("/files"), true);

    // Set headers
    xhr.setRequestHeader("X-Total-Size", totalSize.toString());
    xhr.setRequestHeader("X-File-Name", file.name);

    // Progress event listener
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        const progress = (event.loaded / event.total) * 100;

        const progressBar = document.getElementById("progress-bar");
        const progressText = document.getElementById("progress-text");

        progressBar.style.width = progress + "%";

        //Display file size and sending size in the middle of the progress bar
        progressText.textContent = `${(event.loaded / 1024 / 1024).toFixed(
          2
        )}MB / ${(event.total / 1024 / 1024).toFixed(2)}MB`;
      }
    });

    // On successful upload
    xhr.onload = () => {
      if (xhr.status === 200) {
        totalUploaded += file.size;
        resolve();
      }
    };

    // On error during upload
    xhr.onerror = (error) => {
      console.error(
        `An error occurred while uploading file "${file.name}":`,
        error
      );
      resolve(); // Resolve even on error to proceed to the next file
    };

    // Send the FormData
    xhr.send(formData);
  });
}

async function uploadFiles() {
  const fileInput = document.getElementById("file_open");
  const uploadStatus = document.getElementById("uploadStatus");
  const progressBarContainer = document.getElementById(
    "progress-bar-container"
  );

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

  // Display the final upload status
  uploadStatus.innerHTML = `(${uploadedCount}-${filesArray.length}) All files uploaded successfully`;
  progressBarContainer.style.display = "none";
}

//receive file req
let isReceivingFiles = false;

const sendReceiveReq = (command, signal) =>
  fetch(window.getApiUrl(`/filereq?filereq=${encodeURIComponent(command)}`), {
    signal,
  });

const reportFileProgress = async ({ idx, total, recv, fsize, done, fname }) => {
  const params = new URLSearchParams({
    idx: String(idx),
    recv: String(recv),
    fsize: String(fsize),
    done: done ? "1" : "0",
    fname: fname || "",
  });
  if (total && total > 0) {
    params.set("total", String(total));
  }
  try {
    const res = await fetch(window.getApiUrl(`/fileprogress?${params.toString()}`));
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return Boolean(data && data.cancelled);
  } catch {
    return false;
  }
};

const extractFilename = (contentDisposition, fallbackName) => {
  if (!contentDisposition) return fallbackName;

  const utf8Match = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (utf8Match && utf8Match[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ""));
    } catch {
      return utf8Match[1].trim();
    }
  }

  const quotedMatch = contentDisposition.match(/filename\s*=\s*"([^"]+)"/i);
  if (quotedMatch && quotedMatch[1]) return quotedMatch[1].trim();

  const unquotedMatch = contentDisposition.match(/filename\s*=\s*([^;\s]+)/i);
  if (unquotedMatch && unquotedMatch[1]) return unquotedMatch[1].trim();

  return fallbackName;
};

const triggerBlobDownload = (blob, filename) => {
  const blobUrl = window.URL.createObjectURL(blob);
  const tempLink = document.createElement("a");
  tempLink.href = blobUrl;
  tempLink.download = filename;
  tempLink.style.display = "none";
  document.body.appendChild(tempLink);
  tempLink.click();
  document.body.removeChild(tempLink);
  // Keep URL valid briefly for the browser download manager, then free memory.
  setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
};

const resetFileReqUI = (fileReqBtn, fileReqContainer) => {
  fileReqBtn.disabled = false;
  fileReqBtn.textContent = "File Request";
  fileReqBtn.style.background = "";
  fileReqBtn.style.color = "";
  if (fileReqContainer) fileReqContainer.style.background = "";
  isReceivingFiles = false;
};

const receiveFiles = async () => {
  if (isReceivingFiles) return;

  const statusMessage = document.getElementById("statusMessage");
  const downloadLink = document.getElementById("downloadLink");
  const fileReqBtn = document.getElementById("fileReqBtn");
  const fileReqContainer = document.getElementById("fileReq");

  if (!statusMessage || !fileReqBtn) return;

  isReceivingFiles = true;
  if (downloadLink) downloadLink.style.display = "none";
  statusMessage.style.display = "block";
  statusMessage.textContent = "Waiting for phone confirmation...";
  fileReqBtn.disabled = true;

  let fileCount = 0;
  let cancelledByPhone = false;

  const downloadNextFile = async () => {
    const activeController = new AbortController();
    const response = await sendReceiveReq("sendFile", activeController.signal);

    if (response.status !== 201 && response.status !== 200) {
      const serverMsg = (await response.text().catch(() => "")).trim();
      throw new Error(serverMsg || `Unexpected response status: ${response.status}`);
    }

    fileCount += 1;
    const filename = extractFilename(
      response.headers.get("Content-Disposition"),
      `file_${fileCount}`
    );

    const contentLength = response.headers.get("content-length");
    const total = contentLength ? parseInt(contentLength, 10) : 0;
    let received = 0;
    let lastProgressSentAt = 0;
    let progressInFlight = false;
    let activeProgressPromise = null;

    const pushProgress = async (forceDone = false) => {
      if (progressInFlight && !forceDone) return false;
      if (forceDone && activeProgressPromise) {
        await activeProgressPromise.catch(() => false);
      }
      progressInFlight = true;
      const reqPromise = reportFileProgress({
        idx: fileCount,
        total: forceDone ? fileCount : 0,
        recv: received,
        fsize: total > 0 ? total : received,
        done: forceDone ? 1 : 0,
        fname: filename,
      })
        .then((isCancelled) => {
          if (isCancelled) {
            cancelledByPhone = true;
            activeController.abort();
          }
          return isCancelled;
        })
        .finally(() => {
          progressInFlight = false;
          if (activeProgressPromise === reqPromise) {
            activeProgressPromise = null;
          }
        });
      activeProgressPromise = reqPromise;
      return reqPromise;
    };

    let blob;
    if (response.body && typeof response.body.getReader === "function") {
      const reader = response.body.getReader();
      const chunks = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        chunks.push(value);
        received += value.length;

        const now = Date.now();
        if (now - lastProgressSentAt >= 450) {
          lastProgressSentAt = now;
          pushProgress(false);
        }

        if (total > 0) {
          const percentage = Math.round((received / total) * 100);
          statusMessage.textContent = `Downloading (#${fileCount}): ${filename}`;
          fileReqBtn.textContent = `${percentage}% downloading`;
          fileReqBtn.style.background = `linear-gradient(90deg, #FFC107 0%, #FFC107 ${percentage}%, #007AFF ${percentage}%, #007AFF 100%)`;
          fileReqBtn.style.color = "#000";
          if (fileReqContainer) {
            fileReqContainer.style.background = `linear-gradient(90deg, rgba(255, 193, 7, 0.3) 0%, rgba(255, 193, 7, 0.3) ${percentage}%, rgba(255, 255, 255, 0.05) ${percentage}%, rgba(255, 255, 255, 0.05) 100%)`;
          }
        } else {
          const mbReceived = (received / 1024 / 1024).toFixed(1);
          statusMessage.textContent = `Downloading (#${fileCount}): ${filename}`;
          fileReqBtn.textContent = `${mbReceived}MB downloading`;
        }
      }

      if (cancelledByPhone) {
        throw new Error("Transfer cancelled on phone.");
      }
      blob = new Blob(chunks);
    } else {
      statusMessage.textContent = `Downloading (#${fileCount}): ${filename}`;
      blob = await response.blob();
      received = blob.size;
    }

    if (response.status === 200) {
      const wasCancelled = await pushProgress(true);
      if (wasCancelled || cancelledByPhone) {
        throw new Error("Transfer cancelled on phone.");
      }
      triggerBlobDownload(blob, filename);
      statusMessage.textContent =
        fileCount === 1
          ? `Downloaded: ${filename}`
          : `${fileCount} files downloaded successfully`;
      resetFileReqUI(fileReqBtn, fileReqContainer);
      return;
    }

    triggerBlobDownload(blob, filename);

    // Status 201: prepare UI, confirm not cancelled, and request the next file.
    const wasCancelled = await pushProgress(false);
    if (wasCancelled || cancelledByPhone) {
      throw new Error("Transfer cancelled on phone.");
    }
    fileReqBtn.style.background = "";
    fileReqBtn.style.color = "";
    if (fileReqContainer) fileReqContainer.style.background = "";
    statusMessage.textContent = `Preparing next file (#${fileCount + 1})...`;
    await new Promise((resolve) => setTimeout(resolve, 150));
    await downloadNextFile();
  };

  try {
    await downloadNextFile();
  } catch (error) {
    console.error("Error receiving file:", error);
    statusMessage.textContent =
      cancelledByPhone || error.name === "AbortError"
        ? "Transfer cancelled on phone."
        : error.message || "Download failed";
    resetFileReqUI(fileReqBtn, fileReqContainer);
  }
};
