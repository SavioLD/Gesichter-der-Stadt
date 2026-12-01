/* ============================================================
   Adventskalender – Türchen und Auflösung

   Baut die beiden Story-Grafiken zu einem Türchen:
     das Rätsel mit dem Detailfoto und der Frage,
     die Auflösung mit dem Betrieb.

   Beides 1080 x 1920. Instagram legt in Stories oben rund 250 px
   mit Name und Zeitbalken zu und unten rund 250 px mit Antwortfeld.
   Alles Wichtige liegt deshalb zwischen y = 250 und y = 1670.

   Die Farbe wechselt mit der Zahl: ungerade creme, gerade orange.
   Das gibt dem Highlight einen Rhythmus, ohne dass jemand etwas
   auswählen muss.

   Einmalig:  cd tools && npm install && npx playwright install chromium

   Aufruf:
     node tools/tuerchen.js 1 --bild detail.jpg
     node tools/tuerchen.js 1 --bild detail.jpg --frage "Wo hängt das?"
     node tools/tuerchen.js 1 --loesung aufloesung.jpg --betrieb stauss

   --betrieb nimmt den Slug oder den Namen aus betriebe.json; Name und
   Adresse werden von dort geholt, damit nichts abweicht.

   Ergebnis liegt unter advent/.
============================================================ */
"use strict";

const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const REPO = path.join(__dirname, "..");
const FONTS = path.join(__dirname, "node_modules", "@fontsource");
const ZIEL = path.join(REPO, "advent");

const BREITE = 1080;
const HOEHE = 1920;
const OBEN_FREI = 250;          // Instagrams Kopfzeile
const UNTEN_FREI = 250;         // Antwortfeld

const b64 = (p) => fs.readFileSync(p).toString("base64");
const typ = (p) => (/\.jpe?g$/i.test(p) ? "image/jpeg"
  : /\.webp$/i.test(p) ? "image/webp" : "image/png");

const schriftCss = [
  ["Roboto Condensed", 700, `${FONTS}/roboto-condensed/files/roboto-condensed-latin-700-normal.woff2`],
  ["Inter", 600, `${FONTS}/inter/files/inter-latin-600-normal.woff2`],
  ["Inter", 400, `${FONTS}/inter/files/inter-latin-400-normal.woff2`],
].map(([f, w, p]) =>
  `@font-face{font-family:"${f}";font-style:normal;font-weight:${w};` +
  `src:url(data:font/woff2;base64,${b64(p)}) format("woff2")}`).join("\n");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const STILE = {
  creme:  { grund: "#fbf8f2", schrift: "#2b2622", leise: "#6a6058",
            marke: "#d5782a", badge: "#d5782a", badgeSchrift: "#fbf8f2" },
  orange: { grund: "#d5782a", schrift: "#fbf8f2", leise: "rgba(251,248,242,.78)",
            marke: "#fbf8f2", badge: "#2b2622", badgeSchrift: "#fbf8f2" },
};

function vorlage({ zahl, bild, stil, frage, betrieb, adresse, istLoesung }) {
  const s = STILE[stil];
  /* Die Zahl sitzt als Plakette auf der oberen linken Ecke des Bildes –
     das liest sich sofort als Kalendertürchen. */
  return `<!doctype html><meta charset="utf-8"><style>
${schriftCss}
*{margin:0;padding:0;box-sizing:border-box}
body{width:${BREITE}px;height:${HOEHE}px;overflow:hidden;position:relative;
     background:${s.grund};font-family:"Roboto Condensed",sans-serif;
     -webkit-font-smoothing:antialiased}

.eyebrow{position:absolute;left:92px;right:92px;top:${OBEN_FREI + 40}px;
  font-family:"Inter",sans-serif;font-weight:600;font-size:38px;letter-spacing:.2em;
  text-transform:uppercase;color:${s.marke};display:flex;align-items:center;gap:22px}
.eyebrow::before{content:"";width:21px;height:21px;border-radius:50%;
  background:currentColor;flex:none}

/* Die Kante hält das Türchen auch bei hellen Fotos als Rahmen lesbar. */
.tuer{position:absolute;left:92px;top:492px;width:896px;height:858px;
  border-radius:26px;overflow:hidden;background:#2b2622;
  background-image:url('${bild}');background-size:cover;background-position:center;
  box-shadow:inset 0 0 0 3px rgba(43,38,34,.16)}

.plakette{position:absolute;left:34px;top:434px;width:248px;height:248px;
  border-radius:50%;background:${s.badge};color:${s.badgeSchrift};
  display:flex;align-items:center;justify-content:center;
  font-weight:700;font-size:${String(zahl).length > 1 ? 118 : 138}px;line-height:1;
  letter-spacing:-.02em}

.satz{position:absolute;left:92px;right:92px;top:1410px}
.frage{font-weight:700;font-size:${istLoesung ? 60 : 76}px;line-height:1.02;
  letter-spacing:-.005em;color:${s.schrift};text-transform:uppercase}
.betrieb{font-weight:700;font-size:72px;line-height:1.02;color:${s.schrift};
  text-transform:uppercase;margin-top:6px}
.adresse{font-family:"Inter",sans-serif;font-weight:400;font-size:34px;
  color:${s.leise};margin-top:16px}
.hinweis{font-family:"Inter",sans-serif;font-weight:400;font-size:31px;
  line-height:1.4;color:${s.leise};margin-top:22px}

/* Liegt in Instagrams unterem Bedienbereich – bewusst nur Schmuck. */
.bogen{position:absolute;left:-6%;right:-6%;bottom:0;height:150px;
  background:${stil === "creme" ? "#d5782a" : "#fbf8f2"};
  border-radius:50% 50% 0 0 / 70px 70px 0 0}
.kennung{position:absolute;right:92px;top:${OBEN_FREI + 50}px;
  font-family:"Inter",sans-serif;font-weight:600;font-size:24px;letter-spacing:.14em;
  text-transform:uppercase;color:${s.leise}}
</style>
<div class="eyebrow">Adventskalender</div>
${istLoesung ? `<div class="kennung">Werbung</div>` : ""}
<div class="tuer"></div>
<div class="plakette">${zahl}</div>
<div class="satz">
${istLoesung
  ? `<div class="frage">Türchen ${zahl} war</div>
     <div class="betrieb">${esc(betrieb)}</div>
     ${adresse ? `<div class="adresse">${esc(adresse)}, Rottweil</div>` : ""}`
  : `<div class="frage">${esc(frage)}</div>
     <div class="hinweis">Schreib deinen Tipp in die Kommentare.<br />
       Jeder Kommentar ist ein Los. Ziehung am 25. Dezember.</div>`}
</div>
<div class="bogen"></div>`;
}

/* ------------------------------------------------------- Aufruf --- */

const args = process.argv.slice(2);
const hole = (n) => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : null; };
const zahl = Number(args.find((a) => /^\d+$/.test(a)));

if (!zahl || zahl < 1 || zahl > 24) {
  console.error(`Türchen für den Adventskalender.

  node tools/tuerchen.js <1-24> --bild detail.jpg [--frage "Wo ist das?"]
  node tools/tuerchen.js <1-24> --loesung bild.jpg --betrieb <slug oder name>

  Ergebnis: advent/tuerchen-NN.png bzw. advent/tuerchen-NN-aufloesung.png
  Ungerade Zahlen werden creme, gerade orange.`);
  process.exit(1);
}

const bildPfad = hole("bild") || hole("loesung");
const istLoesung = !!hole("loesung");
if (!bildPfad) { console.error("Es fehlt --bild oder --loesung."); process.exit(1); }

const p = path.isAbsolute(bildPfad) ? bildPfad : path.resolve(process.cwd(), bildPfad);
if (!fs.existsSync(p)) { console.error(`Bild nicht gefunden: ${bildPfad}`); process.exit(1); }

let betrieb = "", adresse = "";
if (istLoesung) {
  const gesucht = hole("betrieb");
  if (!gesucht) { console.error("Für die Auflösung fehlt --betrieb."); process.exit(1); }
  const liste = JSON.parse(fs.readFileSync(path.join(REPO, "betriebe.json"), "utf8"));
  const k = gesucht.toLowerCase();
  const t = liste.find((x) => x.slug === k) ||
            liste.find((x) => x.name.toLowerCase() === k) ||
            liste.find((x) => x.name.toLowerCase().includes(k));
  if (!t) {
    console.error(`„${gesucht}" steht nicht in betriebe.json. Mögliche Schreibweisen:`);
    liste.slice(0, 5).forEach((x) => console.error(`   ${x.slug}  (${x.name})`));
    console.error("   …");
    process.exit(1);
  }
  betrieb = t.name;
  adresse = t.adresse || "";
  console.log(`  · Auflösung für ${betrieb}${adresse ? ", " + adresse : ""}`);
}

(async () => {
  const html = vorlage({
    zahl,
    bild: `data:${typ(p)};base64,${b64(p)}`,
    /* Die Auflösung nimmt die Gegenfarbe ihres Rätsels: gleiche Zahl,
       anderer Grund, damit die beiden Karten sich unterscheiden. */
    stil: (zahl % 2 === 1) !== istLoesung ? "creme" : "orange",
    frage: hole("frage") || "Wo ist das?",
    betrieb, adresse, istLoesung,
  });

  const browser = await chromium.launch(
    process.env.CHROMIUM_PFAD ? { executablePath: process.env.CHROMIUM_PFAD } : {});
  const seite = await browser.newPage({
    viewport: { width: BREITE, height: HOEHE }, deviceScaleFactor: 1 });
  await seite.setContent(html, { waitUntil: "load" });
  await seite.evaluate(() => document.fonts.ready);

  /* Warnen, wenn der Satz in Instagrams Bedienbereich rutscht. */
  const unterkante = await seite.evaluate(() => {
    const s = document.querySelector(".satz");
    return s.getBoundingClientRect().bottom;
  });
  if (unterkante > HOEHE - UNTEN_FREI) {
    console.warn(`  ! Der Text reicht bis y=${Math.round(unterkante)} und liegt damit ` +
                 `unter Instagrams Antwortfeld. Kürzere Frage oder kürzerer Name hilft.`);
  }

  await seite.waitForTimeout(200);
  fs.mkdirSync(ZIEL, { recursive: true });
  const nn = String(zahl).padStart(2, "0");
  const datei = hole("datei") || `tuerchen-${nn}${istLoesung ? "-aufloesung" : ""}.png`;
  await seite.screenshot({ path: path.join(ZIEL, datei) });
  await seite.close();
  await browser.close();
  console.log(`✓ advent/${datei}`);
})();
