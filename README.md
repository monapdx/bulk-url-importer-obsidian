# Bulk Web Clipper for Obsidian

Clip a list of public webpages into Markdown notes. The plugin extracts readable content, keeps links and images as web URLs, and adds the title, source URL, and clipping date to each note.

## Install

1. Extract the ZIP and copy the `bulk-web-clipper` folder into your vault's `.obsidian/plugins/` folder. The plugin files should be at `.obsidian/plugins/bulk-web-clipper/main.js` and `.obsidian/plugins/bulk-web-clipper/manifest.json`.
2. Reload Obsidian and enable **Bulk Web Clipper** under **Settings → Community plugins**.

## Clip a list

Run **Bulk Web Clipper: Clip URLs in bulk** in the command palette, paste one URL per line, and click **Clip pages**. Clips appear under **Web Clips**.

The batch continues through failures. Failed URLs stay in the dialog for editing or retrying. Duplicate URLs in the batch and matching source URLs in existing clips are skipped. Pages with the same title get numbered filenames.

This version works best with public articles and documentation whose text is present in the HTML response. It has no access to your Chrome session. Pages that need JavaScript to load their content may yield an incomplete clip, and images still load from their original hosts.

## 𝐍𝐄𝐄𝐃 𝐂𝐔𝐒𝐓𝐎𝐌 𝐎𝐁𝐒𝐈𝐃𝐈𝐀𝐍 𝐖𝐎𝐑𝐊?

<img align="left" src="https://raw.githubusercontent.com/monapdx/Notelets/5081777813dcfbbbac4da35fe68cc6fab1f9f521/assets/obsidian-icon.svg" height="50">I offer freelance services for custom Obsidian **[plugins](https://community.obsidian.md/plugins/skeletal)**, **[themes](https://community.obsidian.md/themes/electrocution)**, **workflows**, and even complete **vault designs**. 

<a href='https://ko-fi.com/O4O41XT7AO' target='_blank'><img height='36' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi4.png?v=6' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>
