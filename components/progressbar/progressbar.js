// Custom HTML element: <progress-bar-component>
class ProgressBarElement extends HTMLElement {
  constructor() {
    super();
    this.originalText = "";
    this.originalBackground = "";
    this.originalColor = "";
    this.originalContainerBackground = "";
  }

  connectedCallback() {
    const label = this.getAttribute("label") || "File Request";
    this.innerHTML = `
      <div class="progressbar-container" id="fileReq">
        <button class="progressbar-btn" id="fileReqBtn">${label}</button>
        <div class="progressbar-status" id="statusMessage" style="display: none;"></div>
      </div>
    `;
    this.container = this.querySelector(".progressbar-container");
    this.button = this.querySelector(".progressbar-btn");
    this.status = this.querySelector(".progressbar-status");
    
    this.originalText = label;
    this.originalBackground = this.button.style.background;
    this.originalColor = this.button.style.color;
    this.originalContainerBackground = this.container.style.background;
  }

  update(percentage, statusText = null) {
    if (!this.button) return;

    const roundedPct = Math.min(100, Math.max(0, Math.round(percentage)));
    const btnText = `${roundedPct}% downloading`;

    this.button.textContent = btnText;
    this.button.style.background = `linear-gradient(90deg, #FFC107 0%, #FFC107 ${roundedPct}%, #007AFF ${roundedPct}%, #007AFF 100%)`;
    this.button.style.color = "#000";

    if (this.container) {
      this.container.style.background = `linear-gradient(90deg, rgba(255, 193, 7, 0.3) 0%, rgba(255, 193, 7, 0.3) ${roundedPct}%, rgba(255, 255, 255, 0.05) ${roundedPct}%, rgba(255, 255, 255, 0.05) 100%)`;
    }

    if (statusText !== null && this.status) {
      this.status.style.display = "block";
      this.status.textContent = statusText;
    }
  }

  reset() {
    if (!this.button) return;

    this.button.textContent = this.originalText;
    this.button.style.background = this.originalBackground;
    this.button.style.color = this.originalColor;

    if (this.container) {
      this.container.style.background = this.originalContainerBackground;
    }

    if (this.status) {
      this.status.style.display = "none";
      this.status.textContent = "";
    }
  }

  setDisabled(disabled) {
    if (this.button) {
      this.button.disabled = disabled;
    }
  }

  setText(text) {
    if (this.status) {
      this.status.style.display = "block";
      this.status.textContent = text;
    }
  }
}

customElements.define("progress-bar-component", ProgressBarElement);


// Standalone class wrapper for backward-compatibility with custom items
class ProgressBarComponent {
  /**
   * @param {HTMLElement} buttonElement - The button that shows text and progress
   * @param {HTMLElement} [containerElement] - Optional outer container to show subtle progress background
   */
  constructor(buttonElement, containerElement = null) {
    this.button = buttonElement;
    this.container = containerElement;
    this.originalText = buttonElement ? (buttonElement.tagName === "INPUT" ? buttonElement.value : buttonElement.textContent) : "";
    this.originalBackground = buttonElement ? buttonElement.style.background : "";
    this.originalColor = buttonElement ? buttonElement.style.color : "";
    this.originalContainerBackground = containerElement ? containerElement.style.background : "";
  }

  /**
   * Update progress
   * @param {number} percentage - Progress percentage (0 - 100)
   * @param {string} [statusText] - Text to show on the button (defaults to "X% downloading")
   */
  update(percentage, statusText = null) {
    if (!this.button) return;

    const roundedPct = Math.min(100, Math.max(0, Math.round(percentage)));
    const text = statusText !== null ? statusText : `${roundedPct}% downloading`;
    
    // Update button content
    if (this.button.tagName === "INPUT") {
      this.button.value = text;
    } else {
      this.button.textContent = text;
    }

    // Apply button progress gradient
    this.button.style.background = `linear-gradient(90deg, #FFC107 0%, #FFC107 ${roundedPct}%, #007AFF ${roundedPct}%, #007AFF 100%)`;
    this.button.style.color = "#000";

    // Apply container progress gradient if provided
    if (this.container) {
      this.container.style.background = `linear-gradient(90deg, rgba(255, 193, 7, 0.3) 0%, rgba(255, 193, 7, 0.3) ${roundedPct}%, rgba(255, 255, 255, 0.05) ${roundedPct}%, rgba(255, 255, 255, 0.05) 100%)`;
    }
  }

  /**
   * Reset styling to original values
   */
  reset() {
    if (!this.button) return;

    if (this.button.tagName === "INPUT") {
      this.button.value = this.originalText;
    } else {
      this.button.textContent = this.originalText;
    }

    this.button.style.background = this.originalBackground;
    this.button.style.color = this.originalColor;

    if (this.container) {
      this.container.style.background = this.originalContainerBackground;
    }
  }
}

// Expose globally
window.ProgressBarComponent = ProgressBarComponent;
