# Bulk Web Clipper for Obsidian

Clip a list of public webpages into Markdown notes. The plugin extracts readable content, keeps links and images as web URLs, and adds the title, source URL, and clipping date to each note.

## Install

1. Extract the ZIP and copy the `bulk-web-clipper` folder into your vault's `.obsidian/plugins/` folder. The plugin files should be at `.obsidian/plugins/bulk-web-clipper/main.js` and `.obsidian/plugins/bulk-web-clipper/manifest.json`.
2. Reload Obsidian and enable **Bulk Web Clipper** under **Settings → Community plugins**.

## Clip a list

Run **Bulk Web Clipper: Clip URLs in bulk** in the command palette, paste one URL per line, and click **Clip pages**. Clips appear under **Web Clips**.

The batch continues through failures. Failed URLs stay in the dialog for editing or retrying. Duplicate URLs in the batch and matching source URLs in existing clips are skipped. Pages with the same title get numbered filenames.

This version works best with public articles and documentation whose text is present in the HTML response. It has no access to your Chrome session. Pages that need JavaScript to load their content may yield an incomplete clip, and images still load from their original hosts.

## Build from source

Use Node.js 20 or later. Run `npm ci` and `npm run build` from the plugin folder to regenerate `main.js`.
