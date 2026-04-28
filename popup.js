const KEYS = ["enabled", "autoplay", "speed2x", "quality240p", "autoNext"];

const DEFAULTS = {
  enabled: true,
  autoplay: true,
  speed2x: true,
  quality240p: true,
  autoNext: true,
};

// Load saved settings and reflect them in the UI
chrome.storage.local.get(DEFAULTS, (settings) => {
  for (const key of KEYS) {
    document.getElementById(key).checked = settings[key];
  }
  updateFeatureRowState(settings.enabled);
});

// Save a single key on toggle and update dependent UI
for (const key of KEYS) {
  document.getElementById(key).addEventListener("change", (e) => {
    const value = e.target.checked;
    chrome.storage.local.set({ [key]: value });
    if (key === "enabled") updateFeatureRowState(value);
  });
}

// Grey out feature rows when the master toggle is off
function updateFeatureRowState(enabled) {
  const featureCheckboxIds = ["autoplay", "speed2x", "quality240p", "autoNext"];
  for (const id of featureCheckboxIds) {
    const checkbox = document.getElementById(id);
    const row = checkbox.closest(".feature-row");
    checkbox.disabled = !enabled;
    row.classList.toggle("disabled", !enabled);
  }
}
