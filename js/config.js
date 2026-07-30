/* ==========================================================================
   Server Configuration
   Defines the target IP and port for Tasker HTTP Server API requests.
   ========================================================================== */

window.SERVER_CONFIG = {
  // Tasker HTTP Server IP and Port
  SERVER_IP: "192.168.1.4",
  SERVER_PORT: "8000",

  /**
   * Returns the base URL for backend API requests.
   * If running locally on PC (e.g. 127.0.0.1 or localhost), routes requests to the phone IP.
   * If hosted directly on the phone, returns relative path ("").
   */
  getApiBaseUrl() {
    const isLocalhost =
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "";

    if (isLocalhost) {
      return `http://${this.SERVER_IP}:${this.SERVER_PORT}`;
    }
    return "";
  },
};

/**
 * Global helper function to format API endpoints.
 * @param {string} path - The relative endpoint path, e.g. "/command" or "/auth"
 * @returns {string} The full API URL or relative path based on config.
 */
window.getApiUrl = function (path) {
  if (!path) return path;
  // If it's already an absolute HTTP/HTTPS URL, leave it untouched
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const baseUrl = window.SERVER_CONFIG.getApiBaseUrl();
  if (!baseUrl) return path;
  const formattedPath = path.startsWith("/") ? path : "/" + path;
  return `${baseUrl}${formattedPath}`;
};
