const { Plugin, Modal, Notice, htmlToMarkdown, requestUrl } = require("obsidian");
const { extractPage, filename, webUrl } = require("./clip");

const FOLDER = "Web Clips";

class ClipDialog extends Modal {
  onOpen() {
    this.setTitle("Clip URLs in bulk");
    const label = this.contentEl.createEl("label", { text: "URLs, one per line" });
    const input = label.createEl("textarea", { attr: {
      rows: "8",
      placeholder: "https://example.com/article",
      spellcheck: "false",
      style: "display:block;width:100%;margin:0.5em 0",
    } });
    this.contentEl.createEl("p", { text: 'Each page is saved as a Markdown note in "Web Clips".' });
    const button = this.contentEl.createEl("button", { text: "Clip pages", cls: "mod-cta" });
    const status = this.contentEl.createDiv({ attr: { role: "status", style: "margin-top:0.75em" } });
    const results = this.contentEl.createDiv();
    input.focus();

    button.addEventListener("click", async () => {
      const lines = input.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      if (!lines.length) {
        status.setText("Enter at least one URL.");
        input.focus();
        return;
      }
      if (this.plugin.running) {
        status.setText("A batch is already running.");
        return;
      }

      button.disabled = input.disabled = this.plugin.running = true;
      results.empty();
      try {
        const batch = await this.plugin.clipBatch(lines, (current, total) => {
          status.setText(`Processing ${current} of ${total}…`);
        });
        const summary = `Created ${batch.saved} · Skipped ${batch.skipped} · Failed ${batch.failed.length}`;
        status.setText(summary);
        new Notice("Bulk Web Clipper — " + summary);
        if (batch.failed.length) {
          const list = results.createEl("ul", { attr: { style: "max-height:10em;overflow:auto;overflow-wrap:anywhere" } });
          for (const { url, reason } of batch.failed) list.createEl("li", { text: `${url} — ${reason}` });
          input.value = batch.failed.map(({ url }) => url).join("\n");
          button.setText("Retry these URLs");
        } else {
          input.value = "";
          button.setText("Clip pages");
        }
      } catch (error) {
        status.setText(error.message || "Could not start the batch.");
      } finally {
        button.disabled = input.disabled = this.plugin.running = false;
      }
    });
  }

  onClose() {
    this.contentEl.empty();
  }
}

module.exports = class BulkWebClipper extends Plugin {
  onload() {
    this.addCommand({
      id: "clip-urls",
      name: "Clip URLs in bulk",
      callback: () => {
        if (this.running) {
          new Notice("A clipping batch is already running.");
          return;
        }
        const dialog = new ClipDialog(this.app);
        dialog.plugin = this;
        dialog.open();
      },
    });
  }

  async clipBatch(lines, onProgress) {
    const vault = this.app.vault;
    const result = { saved: 0, skipped: 0, failed: [] };
    const seen = new Set();
    const existing = new Set(vault.getMarkdownFiles()
      .filter((file) => file.parent?.path === FOLDER)
      .map((file) => this.app.metadataCache.getFileCache(file)?.frontmatter?.["source-url"]));

    for (const [index, line] of lines.entries()) {
      onProgress(index + 1, lines.length);
      try {
        const url = webUrl(line);
        url.hash = "";
        if (seen.has(url.href) || existing.has(url.href)) {
          result.skipped++;
          continue;
        }
        seen.add(url.href);

        const clip = await this.fetchClip(url.href);
        if (!vault.getAbstractFileByPath(FOLDER)) await vault.createFolder(FOLDER);
        const base = filename(clip.title);
        let path = `${FOLDER}/${base}.md`;
        for (let suffix = 2; vault.getAbstractFileByPath(path); suffix++) {
          path = `${FOLDER}/${base} ${suffix}.md`;
        }
        const note = [
          "---",
          `title: ${JSON.stringify(clip.title)}`,
          `source-url: ${JSON.stringify(url.href)}`,
          `clipped-at: ${new Date().toISOString()}`,
          "---",
          "",
          clip.markdown,
          "",
        ].join("\n");
        await vault.create(path, note);
        result.saved++;
      } catch (error) {
        result.failed.push({ url: line, reason: error.message || "Import failed." });
      }
    }

    return result;
  }

  async fetchClip(url) {
    let timer;
    let response;
    try {
      response = await Promise.race([
        requestUrl({ url, throw: false }),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("Request timed out.")), 20000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
    if (response.status < 200 || response.status >= 300) throw new Error(`HTTP ${response.status}`);
    const type = Object.entries(response.headers).find(([key]) => key.toLowerCase() === "content-type")?.[1];
    if (type && !/^(?:text\/html|application\/xhtml\+xml)(?:\s*;|\s*$)/i.test(type.trim())) {
      throw new Error("The URL did not return an HTML page.");
    }
    if (response.text.length > 5_000_000) throw new Error("The page is too large to clip.");

    const page = extractPage(response.text, url, document);
    const markdown = htmlToMarkdown(page.html).trim();
    if (!markdown) throw new Error("No Markdown content could be extracted.");
    return { title: page.title, markdown };
  }
};
