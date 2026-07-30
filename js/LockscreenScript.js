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
  const timeString = `${hours}:${minutes} `;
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
const sendReceiveReq = (command) =>
  fetch(window.getApiUrl(`/filereq?filereq=${encodeURIComponent(command)}`));

const receiveFiles = () => {
  // Display the status message
  const statusMessage = document.getElementById("statusMessage");
  const downloadLink = document.getElementById("downloadLink");
  const fileReqBtn = document.getElementById("fileReqBtn");
  const fileReqContainer = document.getElementById("fileReq");

  if (!statusMessage || !downloadLink || !fileReqBtn) return;

  statusMessage.style.display = "block";
  statusMessage.textContent = "Request sent. Please wait";
  fileReqBtn.disabled = true;

  // Define a recursive function to handle downloading multiple files
  const downloadNextFile = () => {
    sendReceiveReq("sendFile")
      .then(async (response) => {
        if (response.status === 201 || response.status === 200) {
          // Extract the filename from the Content-Disposition header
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
            downloadLink.setAttribute("download", filename); // Set the download attribute
            downloadLink.click(); // Trigger the click event to initiate download

            if (response.status === 200) {
              // All files have been downloaded, display a completion message
              statusMessage.textContent = "All files downloaded successfully";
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
            // If the filename couldn't be extracted, display an error message
            statusMessage.textContent = "Filename not found in the response";
            fileReqBtn.disabled = false;
            fileReqBtn.textContent = "File Request";
            fileReqBtn.style.background = "";
            fileReqBtn.style.color = "";
            if (fileReqContainer) fileReqContainer.style.background = "";
            throw new Error("Filename not found in the response");
          }
        } else {
          // If the status code is neither 201 nor 200, display an error message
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

  // Start downloading files
  downloadNextFile();
};
