# Karim Hoceine — portfolio

My portfolio site. The hero is a playable crash test: eight computers pay out 1,000 refunds, you switch one off, and you see whether anyone gets paid twice. After that come five systems with the numbers behind them, client work, my own products and al-Qira’a, the app for learning Arabic I am building now.

Every number on the page comes from a linked repository:
- 73/74, 10/11 and 0.76 vs 0.73: [rag-nl-overheid](https://github.com/karimhoceine2-netizen/rag-nl-overheid) `evals/results/` (question set v2)
- 35/38 and 72/74: the same evaluation
- 28% to 5%, 67 of 74, 250 of 1,337, 55% to 59%, 14% to 11% and 690 of 1,011: [second-guess](https://github.com/karimhoceine2-netizen/second-guess) `results/` and `site/rounds.js`
- 0 vs 41: [rewind](https://github.com/karimhoceine2-netizen/rewind) `docs/RESULTS.md`

No framework, no build step, no analytics, no cookies, no contact form. The LeadFlow and Dossier Compleet screenshots use demo data.

## Preview

```bash
python3 -m http.server 8097 --bind 127.0.0.1 --directory dist
```

Open <http://127.0.0.1:8097>, or open `dist/index.html` directly.

## Deploy on Vercel

Framework preset **Other**, no build command, output directory **dist** (already set in `vercel.json`, which also adds basic security headers).

## Structure

- `dist/index.html`: home page, content and semantic structure
- `dist/home.css`, `dist/home.js`: layout, scroll and pointer motion, reduced-motion version
- `dist/sim.js`: the crash simulation (Canvas 2D, a simplified model of Rewind)
- `dist/<case>/index.html`: one page per project, styled by `styles.css` and `theme.css`, with `case.js`
- `dist/second-guess/`: also holds the guessing game (`game.js`, `game.css`) and its 20 recorded fixes (`rounds.js`)
- `dist/assets/`: favicon, link-preview image, CV, fonts and screenshots

Fonts: Archivo, Scheherazade New and Geist Mono, self-hosted in `dist/assets/fonts/` (SIL Open Font License, see the license files there). The site makes no third-party requests.

CV: `dist/assets/CV_Karim_Hoceine_EN.pdf` and `CV_Karim_Hoceine_NL.pdf` (without phone number).

## License

[MIT](LICENSE).
