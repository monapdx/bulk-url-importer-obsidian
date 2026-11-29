const { Readability } = require("@mozilla/readability");

function webUrl(value, base) {
  const url = new URL(value, base);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Use an HTTP or HTTPS URL without credentials.");
  }
  return url;
}

function extractPage(html, source, document) {
  // Template contents are inert while the document is being assembled.
  const template = document.createElement("template");
  template.innerHTML = html;
  const page = document.implementation.createHTMLDocument();
  page.body.replaceChildren(template.content);
  const pageTitle = page.querySelector("title")?.textContent.trim();
  const baseTag = page.querySelector("base[href]");
  let base = source;
  if (baseTag) {
    try {
      base = webUrl(baseTag.getAttribute("href"), source).href;
    } catch {
      // An invalid base URL leaves links relative to the requested URL.
    }
  }

  page.title = pageTitle || "";
  page.querySelectorAll(
    "body title, base, script, style, meta[http-equiv], link, iframe, frame, " +
    "object, embed, form, input, button, svg, math, canvas, audio, video, template"
  ).forEach((node) => node.remove());

  const contentBase = page.createElement("base");
  contentBase.href = base;
  page.head.append(contentBase);

  page.querySelectorAll("a[href], img[src]").forEach((node) => {
    const attr = node.localName === "a" ? "href" : "src";
    const value = node.getAttribute(attr).trim();
    try {
      if (!value) throw new Error("Empty URL");
      node.setAttribute(attr, webUrl(value, base).href);
    } catch {
      node.removeAttribute(attr);
    }
  });
  page.querySelectorAll("[srcset]").forEach((node) => node.removeAttribute("srcset"));

  const fallback = page.querySelector("main, article, [role=main]") ?? page.body;
  const fallbackHtml = fallback.innerHTML;
  const hasFallbackText = Boolean(fallback.textContent.trim());
  const article = new Readability(page, { keepClasses: false }).parse();
  if (!article?.textContent.trim() && !hasFallbackText) {
    throw new Error("No readable text found. The page may need JavaScript.");
  }

  return {
    title: (article?.title || pageTitle || new URL(source).hostname).replace(/\s+/g, " ").trim(),
    html: cleanArticle(article?.textContent.trim() ? article.content : fallbackHtml, document),
  };
}

const MARKDOWN_TAGS = new Set([
  "a", "article", "b", "blockquote", "br", "caption", "code", "dd", "del", "div", "dl", "dt",
  "em", "figcaption", "figure", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i", "img",
  "li", "main", "ol", "p", "pre", "s", "section", "span", "strong", "sub", "sup",
  "table", "tbody", "td", "th", "thead", "tr", "ul",
]);

function cleanArticle(html, document) {
  const template = document.createElement("template");
  template.innerHTML = html;
  for (const node of template.content.querySelectorAll("*")) {
    const tag = node.localName;
    if (!MARKDOWN_TAGS.has(tag)) {
      node.replaceWith(...node.childNodes);
      continue;
    }
    for (const { name, value } of Array.from(node.attributes)) {
      const isUrl = (tag === "a" && name === "href") || (tag === "img" && name === "src");
      const isWebUrl = /^https?:\/\//i.test(value);
      const isText = (tag === "img" && name === "alt") || name === "title";
      const isListStart = tag === "ol" && name === "start" && /^-?\d+$/.test(value);
      if (!(isUrl && isWebUrl) && !isText && !isListStart) node.removeAttribute(name);
    }
  }
  return template.innerHTML;
}

function filename(title) {
  let name = title.replace(/[\\/:*?"<>|#^\[\]\x00-\x1f]/g, "-")
    .trim().replace(/^\.+|[. ]+$/g, "").slice(0, 120).trimEnd().replace(/\.+$/, "");
  if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) name = "_" + name;
  return name || "Untitled clip";
}

module.exports = { extractPage, filename, webUrl };
