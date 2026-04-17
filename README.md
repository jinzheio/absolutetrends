# AbsoluteTrends

A Chrome-compatible MV3 extension that injects an AbsoluteTrends comparison panel at the top of Google search result pages.

## Default compare terms

- `GPTs`
- `xam`
- `happy birthday images`

## What it does

- Detects the current Google search keyword from the `q` parameter.
- Prepends a Trends comparison card above the search results.
- Compares the current query against one or more saved benchmark terms.
- Lets you update the compare-term list from the extension options page.

## Load locally

1. Open `chrome://extensions`.
2. Enable Developer Mode.
3. Click `Load unpacked`.
4. Select `/Users/hwang/Projects/ideas/google-trends-compare-extension`.
5. If the extension was already loaded, click `Reload` so the new content script takes effect.

## Notes

- The extension targets Google Search result pages and embeds Google Trends' `fetchComponent` chart directly inside the search results.
- The Trends embed URL is built in [content.js](/Users/hwang/Projects/ideas/google-trends-compare-extension/content.js).
