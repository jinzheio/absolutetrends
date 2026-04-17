const STORAGE_KEYS = {
  compareTerms: "compareTerms",
  geo: "geo",
  timeRange: "timeRange"
};
const DEFAULT_COMPARE_TERMS = ["GPTs", "xam", "happy birthday images"];
const DEFAULT_GEO = "";
const DEFAULT_TIME_RANGE = "today 12-m";

function normalizeTerm(term) {
  return term.trim().replace(/\s+/g, " ");
}

function parseTerms(value) {
  return value
    .split(/\r?\n|,/)
    .map(normalizeTerm)
    .filter(Boolean);
}

function formatTerms(terms) {
  return terms.join("\n");
}

async function loadOptions() {
  const result = await chrome.storage.sync.get({
    [STORAGE_KEYS.compareTerms]: DEFAULT_COMPARE_TERMS,
    [STORAGE_KEYS.geo]: DEFAULT_GEO,
    [STORAGE_KEYS.timeRange]: DEFAULT_TIME_RANGE
  });

  const terms = Array.isArray(result[STORAGE_KEYS.compareTerms]) && result[STORAGE_KEYS.compareTerms].length > 0
    ? result[STORAGE_KEYS.compareTerms]
    : DEFAULT_COMPARE_TERMS;

  document.getElementById("terms").value = formatTerms(terms);
  document.getElementById("geo").value = typeof result[STORAGE_KEYS.geo] === "string"
    ? result[STORAGE_KEYS.geo]
    : DEFAULT_GEO;
  document.getElementById("timeRange").value = typeof result[STORAGE_KEYS.timeRange] === "string"
    ? result[STORAGE_KEYS.timeRange]
    : DEFAULT_TIME_RANGE;
}

async function saveOptions() {
  const textarea = document.getElementById("terms");
  const geo = document.getElementById("geo").value;
  const timeRange = document.getElementById("timeRange").value;
  const status = document.getElementById("status");
  const terms = parseTerms(textarea.value);

  if (terms.length === 0) {
    status.textContent = "Add at least one compare term before saving.";
    return;
  }

  await chrome.storage.sync.set({
    [STORAGE_KEYS.compareTerms]: terms,
    [STORAGE_KEYS.geo]: geo,
    [STORAGE_KEYS.timeRange]: timeRange
  });

  status.textContent = `Saved ${terms.length} compare term${terms.length === 1 ? "" : "s"}, region, and time range.`;
}

async function resetDefaults() {
  document.getElementById("terms").value = formatTerms(DEFAULT_COMPARE_TERMS);
  document.getElementById("geo").value = DEFAULT_GEO;
  document.getElementById("timeRange").value = DEFAULT_TIME_RANGE;
  await chrome.storage.sync.set({
    [STORAGE_KEYS.compareTerms]: DEFAULT_COMPARE_TERMS,
    [STORAGE_KEYS.geo]: DEFAULT_GEO,
    [STORAGE_KEYS.timeRange]: DEFAULT_TIME_RANGE
  });

  document.getElementById("status").textContent = "Default compare terms, region, and time range restored.";
}

document.getElementById("save").addEventListener("click", saveOptions);
document.getElementById("reset").addEventListener("click", resetDefaults);

loadOptions();
