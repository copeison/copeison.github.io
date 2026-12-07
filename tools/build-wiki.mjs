// Builds wiki/ from the Markdown in the daybreak-docs repo, so the docs have one source.
// Run it after the docs change and commit the output:  npm run wiki
// The docs are read from ../daybreak-docs, or from the folder given as the first argument.

import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Marked, Renderer } from "marked";
import hljs from "highlight.js/lib/core";
import csharp from "highlight.js/lib/languages/csharp";
import json from "highlight.js/lib/languages/json";
import xml from "highlight.js/lib/languages/xml";
import bash from "highlight.js/lib/languages/bash";

hljs.registerLanguage("csharp", csharp);
hljs.registerLanguage("json", json);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("bash", bash);

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const docs = resolve(process.argv[2] ?? join(root, "..", "daybreak-docs"));
const out = join(root, "wiki");

if (!existsSync(join(docs, "README.md"))) {
  console.error(`No docs found at ${docs}. Pass the daybreak-docs folder as the first argument.`);
  process.exit(1);
}

// Sidebar order. "file" is the Markdown in the docs repo, null for pages built here.
const pages = [
  { slug: "index", file: "README.md", nav: "Overview" },
  { slug: "addons", file: "addons.md", nav: "Addons" },
  { slug: "chatbox-modules", file: "chatbox-modules.md", nav: "Chatbox modules" },
  { slug: "addon-pages", file: "addon-pages.md", nav: "Addon pages" },
  { slug: "host-api", file: "host-api.md", nav: "Host API" },
  { slug: "store", file: "store.md", nav: "Publishing to the store" },
  { slug: "example-addon", file: null, nav: "Example addon" },
];

// The example addon isn't hosted anywhere, so it gets a page showing its files
function exampleAddonMarkdown() {
  const dir = join(docs, "examples", "ExampleAddon");
  const file = (name, lang) => `## ${name}\n\n\`\`\`${lang}\n${readFileSync(join(dir, name), "utf8").trimEnd()}\n\`\`\`\n`;
  return [
    "# Example addon",
    "",
    "A small working addon to copy from: an entry point with a setting, a chatbox module, and a page that lists avatar parameter changes as they happen. Build it, copy the output into its own folder in the addons folder, and turn it on from the Addons page.",
    "",
    file("ExampleAddon.cs", "csharp"),
    file("addon.json", "json"),
    file("ExampleAddon.csproj", "xml"),
  ].join("\n");
}

// "Members" -> "members", "`GetText()`" -> "gettext", the way GitHub makes heading anchors
function slugify(text) {
  return text.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z]+;|&#\d+;/g, "").replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s/g, "-");
}

// docs links point at .md files and the examples folder, the wiki has .html pages
function rewriteHref(href) {
  if (/^[a-z]+:/i.test(href) || href.startsWith("#")) return href;
  const [path, hash] = href.split("#");
  if (/^examples\/ExampleAddon\/?$/.test(path)) return "example-addon.html" + (hash ? `#${hash}` : "");
  const page = pages.find(p => p.file === path);
  if (page) return `${page.slug}.html` + (hash ? `#${hash}` : "");
  console.warn(`  link to ${href} has no wiki page, left as is`);
  return href;
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function render(markdown) {
  const headings = [];
  const used = new Set();
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        let id = slugify(html);
        for (let n = 1; used.has(id); n++) id = `${slugify(html)}-${n}`;
        used.add(id);
        headings.push({ depth, id, html });
        if (depth === 1) return `<h1>${html}</h1>\n`;
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a>${html}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const t = title ? ` title="${escapeHtml(title)}"` : "";
        const external = /^https?:/.test(href) ? ` rel="noopener"` : "";
        return `<a href="${escapeHtml(rewriteHref(href))}"${t}${external}>${text}</a>`;
      },
      code({ text, lang }) {
        const language = lang && hljs.getLanguage(lang) ? lang : null;
        const body = language ? hljs.highlight(text, { language }).value : escapeHtml(text);
        return `<pre class="code"><code${language ? ` class="language-${language}"` : ""}>${body}</code></pre>\n`;
      },
      table(token) {
        // tables scroll sideways on small screens instead of squashing
        const html = Renderer.prototype.table.call(this, token);
        return `<div class="table-wrap">${html}</div>\n`;
      },
    },
  });
  const html = marked.parse(markdown);
  return { html, headings };
}

function plain(html) {
  return html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function page(current, content, headings) {
  const title = plain(headings.find(h => h.depth === 1)?.html ?? current.nav);
  const index = pages.indexOf(current);
  const prev = pages[index - 1];
  const next = pages[index + 1];
  const onThisPage = headings.filter(h => h.depth === 2);
  const description = plain(content.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? "").slice(0, 160);

  const nav = pages.map(p => {
    const here = p === current;
    const sub = here && onThisPage.length
      ? `\n          <ul class="toc">${onThisPage.map(h => `<li><a href="#${h.id}">${h.html}</a></li>`).join("")}</ul>`
      : "";
    return `        <li${here ? ' class="here"' : ""}><a href="${p.slug}.html"${here ? ' aria-current="page"' : ""}>${p.nav}</a>${sub}</li>`;
  }).join("\n");

  const pager = [
    prev ? `<a class="prev" href="${prev.slug}.html"><span>Previous</span>${prev.nav}</a>` : "<span></span>",
    next ? `<a class="next" href="${next.slug}.html"><span>Next</span>${next.nav}</a>` : "<span></span>",
  ].join("\n        ");

  return `<!doctype html>
<!-- Built by tools/build-wiki.mjs from the daybreak-docs repo. Edit the docs, not this file. -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} · Daybreak wiki</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..700,0..100;1,9..144,300..700,0..100&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap">
  <link rel="stylesheet" href="../assets/wiki.css">
</head>
<body>
  <a class="skip" href="#content">Skip to the page</a>
  <header class="topbar">
    <a class="wordmark" href="../index.html">Daybreak</a>
    <span class="label">wiki</span>
    <nav aria-label="Site">
      <a href="../index.html">Home</a>
      <a href="../index.html#download">Download</a>
    </nav>
  </header>

  <div class="layout">
    <nav class="side" aria-label="Wiki">
      <ul>
${nav}
      </ul>
    </nav>

    <main class="doc" id="content">
${content}
      <nav class="pager" aria-label="Previous and next page">
        ${pager}
      </nav>
    </main>
  </div>
</body>
</html>
`;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const p of pages) {
  const markdown = p.file ? readFileSync(join(docs, p.file), "utf8") : exampleAddonMarkdown();
  const { html, headings } = render(markdown);
  writeFileSync(join(out, `${p.slug}.html`), page(p, html, headings));
  console.log(`  wiki/${p.slug}.html`);
}
console.log(`Built ${pages.length} pages from ${docs}`);
