# Aswini Balakrishnan | Orbital portfolio

A static portfolio with a draggable, ringed planet above an alpine lake. Scroll to fly between the profile, selected projects, journey and contact sections. All artwork, fonts, audio, certificates and the résumé are served locally. No framework, build step, external API or credentials are required.

## Local preview

From this directory run `python3 -m http.server 3000` and open [localhost:3000](http://localhost:3000). Use a local server so the browser can load textures into WebGL. Email copying uses the Clipboard API on localhost and HTTPS. If copying is unavailable, the site selects the address for manual copying.

## Controls

- Drag the planet horizontally to rotate, drag vertically with a mouse to tilt, or tap for a spin. On touchscreens vertical swipes scroll the page.
- Focus the planet and use the arrow keys to rotate. Space or the pause button stops automatic motion. The site starts paused when the system requests reduced motion.
- Use the two arrows at the bottom right to cycle between Amethyst, Glacier and Ember.
- Use the waveform to start or stop the ambient loop. Sound starts off and pauses when the tab is hidden.
- Open a project or certificate to see details. Press Escape or use the close button to return.

## Editing

- Edit the profile, external links, résumé links and certificates in `index.html`. Each project keeps its expanded content in a nearby `template`.
- Replace `assets/Aswini-Balakrishnan-Resume.pdf` to update the résumé.
- Change layouts, colors and motion in `style.css`. Each quadrant of `assets/world/work.webp` supplies a project cover.
- Navigation, dialogs, copy behavior, audio, project tilt and section reveals live in `main.js`.
- `universe.js` renders the planet, rings and moons using WebGL 2. It draws stars and meteors on a separate canvas and uses the section positions to move the camera. An image rendered from the same scene provides a fallback when WebGL 2 is unavailable.

## Publishing to GitHub Pages

Serve the contents of this directory at the root of the Pages source. Keep `index.html`, `style.css`, `main.js`, `universe.js` and `assets/` together. Relative paths support repository URLs such as `/portfolioo/`.

The portrait and certificates are from Aswini’s previous portfolio. The landscape, planet texture, project covers and ambient sound were created for this version. Outfit and DM Sans are bundled under the SIL Open Font License. License files are included in `assets/fonts/`.
