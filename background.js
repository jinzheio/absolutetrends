chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "open-options-page") {
    return false;
  }

  (async () => {
    try {
      await chrome.tabs.create({
        url: chrome.runtime.getURL("options.html")
      });

      sendResponse({ ok: true });
    } catch (error) {
      console.error("Failed to open options page", error);
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  })();

  return true;
});
