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

## Files

- `index.html`: the page
- `assets/site.css`: styles, with each section's sky colour at the top
- `assets/site.js`: the live chatbox, composer, avatar ring and stars
- `assets/favicon.svg`: the icon

## Still to do

- Real download links for Windows and Linux (marked `data-todo` in `index.html`)
- Check the `nix run` line once the flake's public location is settled
- An Open Graph image for link previews
