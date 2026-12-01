/* ============================================================
   Adventskalender – Türchen und Auflösung

   Zwei Karten je Türchen, in zwei Formaten:

     Rätsel     geht als Beitrag in den Feed   1080 x 1350 (4:5)
     Auflösung  geht am Tag darauf als Story   1080 x 1920 (9:16)

   Das Format ergibt sich aus dem Aufruf: --bild baut den Beitrag,
   --loesung die Story. Mit --format lässt sich das übersteuern.

   In der Story legt Instagram oben rund 250 px mit Name und
   Zeitbalken zu und unten rund 250 px mit dem Antwortfeld. Alles
   Wichtige liegt deshalb dazwischen. Im Feed-Beitrag ist das ganze
   Bild sichtbar, dort steht der Satz enger.

   Beide Karten eines Türchens tragen dieselbe Zahl – die Auflösung
   löst dieses Türchen auf, sie ist nicht das nächste. Sie bekommt
   aber die Gegenfarbe, damit die zwei Karten sich unterscheiden.

   Einmalig:  cd tools && npm install && npx playwright install chromium

   Aufruf:
     node tools/tuerchen.js 1 --bild detail.jpg
     node tools/tuerchen.js 1 --bild detail.jpg --frage "Wo hängt das?"
     node tools/tuerchen.js 1 --loesung aufloesung.jpg --betrieb stauss

   Ergebnis liegt unter advent/.
============================================================ */
"use strict";

const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const REPO = path.join(__dirname, "..");
const FONTS = path.join(__dirname, "node_modules", "@fontsource");
const ZIEL = path.join(REPO, "advent");

/* Je Format: Masse und wo die Teile sitzen. */
const FORMATE = {
  beitrag: { breite: 1080, hoehe: 1350, untenFrei: 0,
             eyebrowOben: 78, bildOben: 206, bildHoch: 734,
             satzOben: 992, bogen: 120, frage: 68, betrieb: 64, kerze: 142 },
  story:   { breite: 1080, hoehe: 1920, untenFrei: 250,
             eyebrowOben: 290, bildOben: 492, bildHoch: 858,
             satzOben: 1410, bogen: 150, frage: 76, betrieb: 72, kerze: 172 },
};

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
            marke: "#d5782a", badge: "#d5782a", badgeSchrift: "#fbf8f2",
            schnee: "rgba(43,38,34,.16)", wachs: "#fbf8f2", kontur: "#2b2622" },
  orange: { grund: "#d5782a", schrift: "#fbf8f2", leise: "rgba(251,248,242,.80)",
            marke: "#fbf8f2", badge: "#2b2622", badgeSchrift: "#fbf8f2",
            schnee: "rgba(251,248,242,.26)", wachs: "#fbf8f2", kontur: "#2b2622" },
};

/* Handgesetzte Flocken statt eines Rasters – ein gleichmässiges
   Muster liest sich als Tapete, nicht als Schnee. */
const FLOCKEN = [
  [828, 118, 7], [906, 232, 4], [742, 196, 5], [980, 160, 6], [872, 318, 5],
  [128, 1066, 6], [236, 1150, 4], [62, 1192, 5], [330, 1098, 5], [430, 1178, 4],
  [930, 1092, 6], [1016, 1176, 4], [700, 1142, 5], [548, 1096, 4], [820, 1206, 5],
];

function kerze(s) {
  /* Der Schein hinter der Flamme macht aus dem Symbol eine brennende
     Kerze – ohne ihn liest es sich als Strichzeichnung. */
  return `<svg class="kerze" viewBox="0 0 90 170" aria-hidden="true">
    <defs><radialGradient id="schein">
      <stop offset="0%" stop-color="#f6c667" stop-opacity=".55"/>
      <stop offset="60%" stop-color="#f6c667" stop-opacity=".16"/>
      <stop offset="100%" stop-color="#f6c667" stop-opacity="0"/>
    </radialGradient></defs>
    <circle cx="45" cy="30" r="40" fill="url(#schein)"/>
    <path d="M45 2c9 15 17 21 17 34a17 17 0 0 1-34 0C28 23 36 17 45 2z" fill="#f2a93b"/>
    <path d="M45 20c4 7 8 10 8 16a8 8 0 0 1-16 0c0-6 4-9 8-16z" fill="#fbf0cf"/>
    <rect x="42" y="50" width="6" height="13" rx="3" fill="${s.kontur}"/>
    <rect x="18" y="62" width="54" height="104" rx="8"
          fill="${s.wachs}" stroke="${s.kontur}" stroke-width="4"/>
    <path d="M30 74v26a7 7 0 0 0 14 0" fill="none"
          stroke="${s.kontur}" stroke-width="3.4" stroke-linecap="round"/>
  </svg>`;
}

function vorlage({ zahl, bild, stil, frage, betrieb, adresse, istLoesung, format }) {
  const s = STILE[stil];
  const f = FORMATE[format];
  const flocken = FLOCKEN
    .filter(([, y]) => y < f.hoehe - f.bogen - 20)
    .map(([x, y, r]) =>
      `<span class="flocke" style="left:${x}px;top:${Math.round(y * f.hoehe / 1350)}px;` +
      `width:${r * 2}px;height:${r * 2}px"></span>`).join("");

  return `<!doctype html><meta charset="utf-8"><style>
${schriftCss}
*{margin:0;padding:0;box-sizing:border-box}
body{width:${f.breite}px;height:${f.hoehe}px;overflow:hidden;position:relative;
     background:${s.grund};font-family:"Roboto Condensed",sans-serif;
     -webkit-font-smoothing:antialiased}

.flocke{position:absolute;border-radius:50%;background:${s.schnee}}

.eyebrow{position:absolute;left:92px;top:${f.eyebrowOben}px;
  font-family:"Inter",sans-serif;font-weight:600;font-size:38px;letter-spacing:.2em;
  text-transform:uppercase;color:${s.marke};display:flex;align-items:center;gap:22px}
.eyebrow::before{content:"";width:21px;height:21px;border-radius:50%;
  background:currentColor;flex:none}

/* Haengt an der Oberkante des Bildes, damit sie in beiden Formaten
   frei steht statt an den Rahmen zu stossen. */
.kerze{position:absolute;right:82px;top:${f.bildOben - f.kerze - 16}px;
  width:${Math.round(f.kerze * 90 / 170)}px;height:${f.kerze}px}

/* Die Kante hält das Türchen auch bei hellen Fotos als Rahmen lesbar. */
.tuer{position:absolute;left:92px;top:${f.bildOben}px;width:896px;height:${f.bildHoch}px;
  border-radius:26px;overflow:hidden;background:#2b2622;
  background-image:url('${bild}');background-size:cover;background-position:center;
  box-shadow:inset 0 0 0 3px rgba(43,38,34,.16)}

.plakette{position:absolute;left:34px;top:${f.bildOben - 58}px;width:248px;height:248px;
  border-radius:50%;background:${s.badge};color:${s.badgeSchrift};
  display:flex;align-items:center;justify-content:center;
  font-weight:700;font-size:${String(zahl).length > 1 ? 118 : 138}px;line-height:1;
  letter-spacing:-.02em}

.satz{position:absolute;left:92px;right:92px;top:${f.satzOben}px}
.frage{font-weight:700;font-size:${f.frage}px;line-height:1.02;letter-spacing:-.005em;
  color:${s.schrift};text-transform:uppercase}
.betrieb{font-weight:700;font-size:${f.betrieb}px;line-height:1.02;color:${s.schrift};
  text-transform:uppercase;margin-top:6px}
.adresse{font-family:"Inter",sans-serif;font-weight:400;font-size:33px;
  color:${s.leise};margin-top:14px}
.hinweis{font-family:"Inter",sans-serif;font-weight:400;font-size:30px;
  line-height:1.4;color:${s.leise};margin-top:20px}
.kennung{font-family:"Inter",sans-serif;font-weight:600;font-size:23px;letter-spacing:.14em;
  text-transform:uppercase;color:${s.leise};margin-top:16px}

.bogen{position:absolute;left:-6%;right:-6%;bottom:0;height:${f.bogen}px;
  background:${stil === "creme" ? "#d5782a" : "#fbf8f2"};
  border-radius:50% 50% 0 0 / 70px 70px 0 0}
</style>
${flocken}
<div class="eyebrow">Adventskalender</div>
${kerze(s)}
<div class="tuer"></div>
<div class="plakette">${zahl}</div>
<div class="satz">
${istLoesung
  ? `<div class="frage">Türchen ${zahl} war</div>
     <div class="betrieb">${esc(betrieb)}</div>
     ${adresse ? `<div class="adresse">${esc(adresse)}, Rottweil</div>` : ""}
     <div class="kennung">Werbung</div>`
  : `<div class="frage">${esc(frage)}</div>
     <div class="hinweis">Antwort in die Kommentare und uns folgen.<br />
       Jede richtige Antwort ist ein Los. Ziehung am 25. Dezember.</div>`}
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

  Das Rätsel wird ein Feed-Beitrag (1080 x 1350), die Auflösung eine
  Story (1080 x 1920). Mit --format beitrag|story übersteuerbar.
  Ungerade Türchen sind creme, gerade orange; die Auflösung nimmt
  jeweils die Gegenfarbe.`);
  process.exit(1);
}

const bildPfad = hole("bild") || hole("loesung");
const istLoesung = !!hole("loesung");
if (!bildPfad) { console.error("Es fehlt --bild oder --loesung."); process.exit(1); }

const format = hole("format") || (istLoesung ? "story" : "beitrag");
if (!FORMATE[format]) {
  console.error(`Unbekanntes Format "${format}". Erlaubt: ${Object.keys(FORMATE).join(", ")}`);
  process.exit(1);
}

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
    console.error(`„${gesucht}" steht nicht in betriebe.json.`);
    process.exit(1);
  }
  betrieb = t.name;
  adresse = t.adresse || "";
  console.log(`  · Auflösung für ${betrieb}${adresse ? ", " + adresse : ""}`);
}

(async () => {
  const f = FORMATE[format];
  const html = vorlage({
    zahl,
    bild: `data:${typ(p)};base64,${b64(p)}`,
    /* Die Auflösung nimmt die Gegenfarbe ihres Rätsels. */
    stil: (zahl % 2 === 1) !== istLoesung ? "creme" : "orange",
    frage: hole("frage") || "Wo ist das?",
    betrieb, adresse, istLoesung, format,
  });

  const browser = await chromium.launch(
    process.env.CHROMIUM_PFAD ? { executablePath: process.env.CHROMIUM_PFAD } : {});
  const seite = await browser.newPage({
    viewport: { width: f.breite, height: f.hoehe }, deviceScaleFactor: 1 });
  await seite.setContent(html, { waitUntil: "load" });
  await seite.evaluate(() => document.fonts.ready);

  const unterkante = await seite.evaluate(() =>
    document.querySelector(".satz").getBoundingClientRect().bottom);
  const grenze = f.hoehe - (f.untenFrei || f.bogen);
  if (unterkante > grenze) {
    console.warn(`  ! Der Text reicht bis y=${Math.round(unterkante)}, die Grenze liegt bei ` +
                 `${grenze}. Kürzere Frage oder kürzerer Name hilft.`);
  }

  await seite.waitForTimeout(200);
  fs.mkdirSync(ZIEL, { recursive: true });
  const nn = String(zahl).padStart(2, "0");
  const datei = hole("datei") || `tuerchen-${nn}${istLoesung ? "-aufloesung" : ""}.png`;
  await seite.screenshot({ path: path.join(ZIEL, datei) });
  await seite.close();
  await browser.close();
  console.log(`✓ advent/${datei}  (${f.breite} x ${f.hoehe})`);
})();
