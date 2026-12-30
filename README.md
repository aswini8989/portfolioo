# Aswini Balakrishnan | Portfolio

[View the live portfolio](https://aswini8989.github.io/portfolioo/)

This single-page site uses HTML, CSS and JavaScript. The images, typefaces, certificate scans and PDF résumé are included. It needs no build step or API keys.

## Local preview

From this directory, run `python3 -m http.server 3000` and visit [localhost:3000](http://localhost:3000). The email copy button uses the Clipboard API in secure contexts such as HTTPS and localhost. If copying is unavailable, it selects the address for manual copying.

## Updating the site

- Edit the biography, contact links, project descriptions and certificates in `index.html`. Each project keeps its expanded description and links in its own `template`.
- Replace `assets/Aswini-Balakrishnan-Resume.pdf` and the copy at `resume.pdf` to update the site and older direct links.
- Change colors, spacing and responsive layouts in `style.css`. The four cover illustrations are quadrants of `assets/projects.webp`.
- Navigation, dialogs and clipboard behavior live in `main.js`.

## GitHub Pages

GitHub Pages serves the root of `main` at [https://aswini8989.github.io/portfolioo/](https://aswini8989.github.io/portfolioo/). The site uses relative links for local resources. `intex.html` redirects older links to the homepage.

The portrait and certificates come from Aswini’s earlier portfolio. The illustrated scenes and project covers were created for this site. DM Sans, Caveat and Fraunces are bundled under the SIL Open Font License, with copies in `assets/fonts/`.
