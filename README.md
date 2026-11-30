# daybreak-web

The website for Daybreak, the VRChat OSC app.

Plain HTML, CSS and JavaScript, no build step. Open `index.html` in a browser, or serve the folder with anything static:

```
python -m http.server 8000
```

## The idea

The page is one sunrise. It starts at night at the top and gets lighter section by section until it's morning at the download buttons. The bands between sections carry the time, like the sky at that minute.

The demos are made from the real app:

- The hero chatbox shows the visitor's actual local time, and its song and lyrics move along every second.
- The chatbox composer uses Daybreak's module names, descriptions, order, output formats (small-caps hardware, superscript progress, `💤 AFK for 2ᵐ 5ˢ`) and the 144 character limit, the same way `ModuleManager.Compose` joins them.
- The avatar ring works like the radial view on the Avatar page, and the log under it uses the parameter path format.

If the app's modules change, update `assets/site.js` to match.

## The wiki

`wiki/` holds the addon docs, built from the Markdown in the daybreak-docs repo so there's one source. Don't edit the HTML there. Change the docs, then rebuild and commit the result:

```
npm install
npm run wiki
```

It reads `../daybreak-docs` by default, or pass another folder: `node tools/build-wiki.mjs path/to/daybreak-docs`. Links between docs pages are rewritten to the wiki's pages, and the example addon gets a page of its own showing its files. The page list and sidebar order are at the top of `tools/build-wiki.mjs`.

## Files

- `index.html`: the page
- `assets/site.css`: styles, with each section's sky colour at the top
- `assets/site.js`: the live chatbox, composer, avatar ring and stars
- `assets/wiki.css`: the wiki's styles, morning by default and night in dark mode
- `assets/favicon.svg`: the icon
- `wiki/`: the built docs pages
- `tools/build-wiki.mjs`: builds `wiki/` from daybreak-docs

## Still to do

- Real download links for Windows and Linux (marked `data-todo` in `index.html`)
- Check the `nix run` line once the flake's public location is settled
- An Open Graph image for link previews
