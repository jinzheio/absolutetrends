const STORAGE_KEYS = {
  compareTerms: "compareTerms",
  geo: "geo",
  timeRange: "timeRange"
};
const DEFAULT_COMPARE_TERMS = ["GPTs", "xam", "happy birthday images"];
const DEFAULT_GEO = "";
const DEFAULT_TIME_RANGE = "today 12-m";
const PANEL_ID = "stc-trends-panel";
const INFO_TOOLTIP_TEXT = "Compare the current Google search query against your saved benchmark keywords in Google Trends. Adjust the region and time range in settings.";
let renderVersion = 0;

function normalizeTerm(term) {
  return term.trim().replace(/\s+/g, " ");
}

function parseTerms(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeTerm).filter(Boolean);
  }

  if (typeof value !== "string") {
    return [];
  }

  return value
    .split(/\r?\n|,/)
    .map(normalizeTerm)
    .filter(Boolean);
}

function getSearchQuery() {
  const params = new URLSearchParams(window.location.search);
  return normalizeTerm(params.get("q") || "");
}

function buildCompareTerms(searchQuery, configuredTerms) {
  const seen = new Set();
  const terms = [];

  for (const term of [searchQuery, ...configuredTerms]) {
    const normalized = normalizeTerm(term);
    const key = normalized.toLowerCase();

    if (!normalized || seen.has(key)) {
      continue;
    }

    seen.add(key);
    terms.push(normalized);
  }

  return terms.slice(0, 5);
}

function getGeoLabel(geo) {
  const labels = {
    "": "Worldwide",
    US: "United States",
    GB: "United Kingdom",
    CA: "Canada",
    AU: "Australia",
    DE: "Germany",
    FR: "France",
    JP: "Japan",
    SG: "Singapore",
    HK: "Hong Kong"
  };

  return labels[geo] || geo || "Worldwide";
}

function getTimeRangeLabel(timeRange) {
  const labels = {
    "now 7-d": "Past 7 days",
    "today 1-m": "Past 30 days",
    "today 3-m": "Past 3 months",
    "today 12-m": "Past 12 months",
    "today 5-y": "Past 5 years"
  };

  return labels[timeRange] || timeRange;
}

function getExploreUrl(terms, geo, timeRange) {
  const url = new URL("https://trends.google.com/trends/explore");
  url.searchParams.set("date", timeRange);
  if (geo) {
    url.searchParams.set("geo", geo);
  }
  url.searchParams.set("q", terms.join(","));
  return url.toString();
}

function getEmbedUrl(terms, geo, timeRange) {
  const url = new URL("https://trends.google.com/trends/embed/explore/TIMESERIES");
  url.searchParams.set("req", JSON.stringify({
    comparisonItem: terms.map((term) => ({
      keyword: term,
      geo,
      time: timeRange
    })),
    category: 0,
    property: ""
  }));
  url.searchParams.set("tz", String(-new Date().getTimezoneOffset()));
  url.searchParams.set("hl", "en");
  return url.toString();
}

function createChip(term) {
  const chip = document.createElement("span");
  chip.className = "stc-chip";
  chip.textContent = term;
  return chip;
}

function createInfoButton() {
  const wrapper = document.createElement("div");
  wrapper.className = "stc-panel__info-wrap";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "stc-panel__info";
  button.textContent = "i";
  button.setAttribute("aria-label", "How AbsoluteTrends works");

  const tooltip = document.createElement("div");
  tooltip.className = "stc-panel__tooltip";
  tooltip.textContent = INFO_TOOLTIP_TEXT;

  wrapper.appendChild(button);
  wrapper.appendChild(tooltip);
  return wrapper;
}

function createPanel(terms, geo, timeRange) {
  const wrapper = document.createElement("section");
  wrapper.className = "stc-panel";
  wrapper.id = PANEL_ID;

  const header = document.createElement("div");
  header.className = "stc-panel__header";

  const headerContent = document.createElement("div");
  const titleRow = document.createElement("div");
  titleRow.className = "stc-panel__title-row";

  const title = document.createElement("h2");
  title.className = "stc-panel__title";
  title.textContent = "AbsoluteTrends";

  titleRow.appendChild(title);
  titleRow.appendChild(createInfoButton());

  const subtitle = document.createElement("p");
  subtitle.className = "stc-panel__subtitle";
  subtitle.textContent = `${getGeoLabel(geo)} · ${getTimeRangeLabel(timeRange)}`;

  const chips = document.createElement("div");
  chips.className = "stc-panel__chips";
  terms.forEach((term) => chips.appendChild(createChip(term)));

  headerContent.appendChild(titleRow);
  headerContent.appendChild(subtitle);
  headerContent.appendChild(chips);

  const actions = document.createElement("div");
  actions.className = "stc-panel__actions";

  const optionsLink = document.createElement("button");
  optionsLink.type = "button";
  optionsLink.className = "stc-panel__link";
  optionsLink.textContent = "Edit settings";
  optionsLink.addEventListener("click", async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        type: "open-options-page"
      });

      if (!response?.ok) {
        throw new Error(response?.error || "Unable to open options page");
      }
    } catch (error) {
      console.error("Failed to open settings", error);
    }
  });

  const openLink = document.createElement("a");
  openLink.className = "stc-panel__link";
  openLink.href = getExploreUrl(terms, geo, timeRange);
  openLink.target = "_blank";
  openLink.rel = "noreferrer";
  openLink.textContent = "Open in Trends";

  actions.appendChild(optionsLink);
  actions.appendChild(openLink);

  header.appendChild(headerContent);
  header.appendChild(actions);

  const body = document.createElement("div");
  body.className = "stc-panel__body";

  const loading = document.createElement("div");
  loading.className = "stc-panel__loading";
  loading.textContent = "Loading Google Trends comparison...";

  body.appendChild(loading);
  wrapper.appendChild(header);
  wrapper.appendChild(body);

  return wrapper;
}

function createIframe(terms, geo, timeRange) {
  const iframe = document.createElement("iframe");
  iframe.className = "stc-trends-frame";
  iframe.loading = "lazy";
  iframe.referrerPolicy = "origin";
  iframe.scrolling = "no";
  iframe.src = getEmbedUrl(terms, geo, timeRange);
  iframe.title = `Google Trends comparison for ${terms.join(", ")}`;
  return iframe;
}

function getInsertionTarget() {
  const main = document.querySelector('div[role="main"]');
  if (main) {
    return {
      container: main,
      mode: "prepend"
    };
  }

  for (const selector of ["#rso", "#search", "#res", "#ires"]) {
    const node = document.querySelector(selector);
    if (node?.parentNode) {
      return {
        container: node,
        mode: "before"
      };
    }
  }

  return document.body
    ? {
        container: document.body,
        mode: "prepend"
      }
    : null;
}

function mountPanel(terms, geo, timeRange) {
  const previous = document.getElementById(PANEL_ID);
  if (previous) {
    previous.remove();
  }

  const target = getInsertionTarget();
  if (!target) {
    return;
  }

  const panel = createPanel(terms, geo, timeRange);
  if (target.mode === "before") {
    target.container.parentNode.insertBefore(panel, target.container);
    return;
  }

  target.container.insertBefore(panel, target.container.firstChild);
}

function updatePanelContent(contentNode) {
  const panel = document.getElementById(PANEL_ID);
  if (!panel) {
    return;
  }

  const body = panel.querySelector(".stc-panel__body");
  if (!body) {
    return;
  }

  body.replaceChildren(contentNode);
}

function mountMessage(message, className) {
  const previous = document.getElementById(PANEL_ID);
  if (previous) {
    previous.remove();
  }

  const target = getInsertionTarget();
  if (!target) {
    return;
  }

  const wrapper = document.createElement("section");
  wrapper.className = "stc-panel";
  wrapper.id = PANEL_ID;

  const content = document.createElement("div");
  content.className = className;
  content.textContent = message;

  wrapper.appendChild(content);
  if (target.mode === "before") {
    target.container.parentNode.insertBefore(wrapper, target.container);
    return;
  }

  target.container.insertBefore(wrapper, target.container.firstChild);
}

async function loadSettings() {
  const result = await chrome.storage.sync.get({
    [STORAGE_KEYS.compareTerms]: DEFAULT_COMPARE_TERMS,
    [STORAGE_KEYS.geo]: DEFAULT_GEO,
    [STORAGE_KEYS.timeRange]: DEFAULT_TIME_RANGE
  });

  const configuredTerms = parseTerms(result[STORAGE_KEYS.compareTerms]);
  return {
    compareTerms: configuredTerms.length > 0 ? configuredTerms : DEFAULT_COMPARE_TERMS,
    geo: typeof result[STORAGE_KEYS.geo] === "string" ? result[STORAGE_KEYS.geo] : DEFAULT_GEO,
    timeRange: typeof result[STORAGE_KEYS.timeRange] === "string"
      ? result[STORAGE_KEYS.timeRange]
      : DEFAULT_TIME_RANGE
  };
}

async function renderPanel() {
  const currentRenderVersion = ++renderVersion;
  const searchQuery = getSearchQuery();
  if (!searchQuery) {
    return;
  }

  try {
    const settings = await loadSettings();
    const terms = buildCompareTerms(searchQuery, settings.compareTerms);

    if (terms.length < 2) {
      mountMessage(
        "Add at least one compare term in the extension settings to render a Trends comparison.",
        "stc-panel__empty"
      );
      return;
    }

    mountPanel(terms, settings.geo, settings.timeRange);
    if (currentRenderVersion !== renderVersion) {
      return;
    }
    updatePanelContent(createIframe(terms, settings.geo, settings.timeRange));
  } catch (error) {
    if (currentRenderVersion !== renderVersion) {
      return;
    }

    console.error("Failed to render trends panel", error);
    mountMessage(
      "The Trends panel could not be embedded on this page. Open the Trends link in the card, or try again after refreshing.",
      "stc-panel__error"
    );
  }
}

let lastUrl = location.href;

function watchNavigation() {
  const observer = new MutationObserver(() => {
    if (location.href === lastUrl) {
      return;
    }

    lastUrl = location.href;
    renderPanel();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });
}

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (
    areaName === "sync" &&
    (changes[STORAGE_KEYS.compareTerms] || changes[STORAGE_KEYS.geo] || changes[STORAGE_KEYS.timeRange])
  ) {
    renderPanel();
  }
});

renderPanel();
watchNavigation();
