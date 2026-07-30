// Controls Page Playback, Media and Tasker commands

window.setupControlsPage = () => {
  // Bind media control clicks
  const mediaVolumeElement = document.querySelector("#media_volume");
  document.querySelectorAll(".media_button").forEach((button) => {
    const command = button.getAttribute("command");
    button.onclick = async () => {
      const result = await fetchGetText(`/mediacontrol?command=${command}`);
      if (mediaVolumeElement) {
        mediaVolumeElement.innerText = result;
      }
    };
  });

  // Get options/tasks from Tasker
  getTasks();
};

const getTasks = () => {
  fetch(window.getApiUrl(`/tasks?task=${encodeURIComponent("tasks")}`))
    .then((response) => response.text())
    .then((taskList) => {
      const selectElement = document.getElementById("tasks");
      if (!selectElement) return;

      // Clear except placeholder
      selectElement.innerHTML = '<option value="">--Choose Task to run--</option>';

      const tasksArray = taskList.split(",");
      tasksArray.forEach((task) => {
        if (!task.trim()) return;
        const option = document.createElement("option");
        option.value = task;
        option.textContent = task;
        selectElement.appendChild(option);
      });
    })
    .catch((error) => {
      console.error("Error fetching tasks:", error);
    });
};

window.sendSelectedTask = () => {
  const selectElement = document.getElementById("tasks");
  if (!selectElement) return;
  const selectedTask = selectElement.value;

  if (selectedTask) {
    fetch(window.getApiUrl(`/tasks?set_task=${encodeURIComponent(selectedTask)}`))
      .catch((error) => {
        console.error("Error sending selected task:", error);
      });
  }
};

// Command dispatcher functions
window.sayHello = () => sendSay("Hello everyone!");
const sendSay = (command) =>
  fetch(window.getApiUrl(`/command?say=${encodeURIComponent(command)}`));

window.shutUp = () => sendShutUp("ShutUp");
const sendShutUp = (command) =>
  fetch(window.getApiUrl(`/command?shut=${encodeURIComponent(command)}`));

window.killApp = () => sendKillApp("KillApp");
const sendKillApp = (command) =>
  fetch(window.getApiUrl(`/command?killapp=${encodeURIComponent(command)}`));

window.lock = () => sendLock("lock");
const sendLock = (command) =>
  fetch(window.getApiUrl(`/command?lock=${encodeURIComponent(command)}`));

window.unlock = () => sendUnlock("unlock");
const sendUnlock = (command) =>
  fetch(window.getApiUrl(`/command?unlock=${encodeURIComponent(command)}`));
