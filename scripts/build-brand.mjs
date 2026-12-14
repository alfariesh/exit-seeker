#!/usr/bin/env node
// Builds every brand picture from one drawing, mobile/assets/brand/exit-mark.svg (Phase 6.2, DESIGN.md §11):
// the app's icons, splash and notification icon, the wallet favicon served by the backend, and — once the phone
// screenshots are in docs/screenshots/ — the dApp Store banner, the store feature graphic and the captioned store
// screenshots. Pictures are drawn as HTML and photographed by headless Chrome, so the mark's own path is used at
// every size and the text uses the app's fonts.
//
//   node scripts/build-brand.mjs icons    # app + backend icons
//   node scripts/build-brand.mjs store    # banner, feature graphic, captioned screenshots
//   node scripts/build-brand.mjs          # both
//
// CHROME_PATH overrides the browser (default: Google Chrome on macOS).
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const chrome =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const what = process.argv[2] ?? "all";

// sRGB values of the theme tokens (mobile/src/global.css, the same as widget-palette.ts).
const color = {
  background: "#060e23",
  surface: "#0e1830",
  surfaceSecondary: "#16223b",
  border: "#26324d",
  foreground: "#f2f5fb",
  muted: "#9fabc2",
  accent: "#b4f24e",
};

const markSource = readFileSync(
  join(root, "mobile/assets/brand/exit-mark.svg"),
  "utf8",
);
const markPath = /\sd="([^"]+)"/.exec(markSource)?.[1];
if (!markPath) throw new Error("build-brand: no path in exit-mark.svg");

function mark(size, fill) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" style="display:block"><path fill="${fill}" fill-rule="evenodd" d="${markPath}"/></svg>`;
}

function fontFace(family, file) {
  const data = readFileSync(
    join(root, "mobile/node_modules/@expo-google-fonts", file),
  ).toString("base64");
  return `@font-face{font-family:'${family}';src:url(data:font/ttf;base64,${data}) format('truetype')}`;
}

let fonts = "";
function loadFonts() {
  fonts ||= [
    fontFace("Inter", "inter/400Regular/Inter_400Regular.ttf"),
    fontFace("InterMedium", "inter/500Medium/Inter_500Medium.ttf"),
    fontFace("InterBold", "inter/700Bold/Inter_700Bold.ttf"),
  ].join("");
  return fonts;
}

const work = mkdtempSync(join(tmpdir(), "exit-brand-"));

function page(body, { width, height, background = "transparent", css = "" }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${css.includes("font-family") ? loadFonts() : ""}
html,body{margin:0;padding:0;width:${width}px;height:${height}px;overflow:hidden;background:${background}}
*{box-sizing:border-box}
${css}
</style></head><body>${body}</body></html>`;
}

function pngSize(file) {
  const bytes = readFileSync(file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function render(out, width, height, body, options = {}) {
  const html = join(work, `${out.replaceAll("/", "_")}.html`);
  writeFileSync(html, page(body, { width, height, ...options }));
  const target = join(root, out);
  mkdirSync(dirname(target), { recursive: true });
  execFileSync(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--default-background-color=00000000",
      "--virtual-time-budget=3000",
      `--window-size=${width},${height}`,
      `--screenshot=${target}`,
      `file://${html}`,
    ],
    { stdio: "ignore" },
  );
  const size = pngSize(target);
  if (size.width !== width || size.height !== height) {
    throw new Error(
      `build-brand: ${out} is ${size.width}×${size.height}, expected ${width}×${height}`,
    );
  }
  console.log(`${out}  ${width}×${height}`);
}

// The room behind the sign: midnight blue, a little lighter at the top.
const roomBackground = `radial-gradient(120% 90% at 50% 0%, #16264d 0%, ${color.background} 62%)`;

function centred(size, fill, share) {
  const side = Math.round(size * share);
  return `<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center">${mark(side, fill)}</div>`;
}

// A square icon with no transparency (launcher fallback, dApp Store icon, favicons).
function squareIcon(out, size) {
  render(out, size, size, centred(size, color.accent, 0.5), {
    background: roomBackground,
  });
}

function icons() {
  squareIcon("mobile/assets/images/icon.png", 1024);
  squareIcon("mobile/assets/images/favicon.png", 48);
  squareIcon("api/src/assets/favicon.png", 192);
  squareIcon("docs/brand/icon-512.png", 512);

  // Adaptive icon: the launcher shows the middle 72 of 108 dp and may cut it to a circle (61 % of the side), so
  // the mark takes 38 % of the canvas and stays inside that circle with room to spare.
  render("mobile/assets/images/android-icon-background.png", 1024, 1024, "", {
    background: roomBackground,
  });
  render(
    "mobile/assets/images/android-icon-foreground.png",
    1024,
    1024,
    centred(1024, color.accent, 0.38),
  );
  render(
    "mobile/assets/images/android-icon-monochrome.png",
    1024,
    1024,
    centred(1024, "#ffffff", 0.38),
  );

  // Status bar icon: Android uses only the alpha channel; 20 of 24 dp is the usual live area.
  render(
    "mobile/assets/images/notification-icon.png",
    96,
    96,
    centred(96, "#ffffff", 0.8),
  );

  // Splash: the mark alone on the app background colour set in app.json.
  render(
    "mobile/assets/images/splash-icon.png",
    512,
    512,
    centred(512, color.accent, 1),
  );
}

// Store pictures -------------------------------------------------------------------------------------------------

// One captioned screenshot per phone screenshot, in this order. The heading's <em> part is drawn in the accent.
const shots = [
  {
    file: "01-portfolio.png",
    heading: "See what your tokens are <em>worth if you sell now</em>",
    text: "Estimated exit value next to paper value, for every token in the wallet.",
  },
  {
    file: "02-token.png",
    heading: "Know <em>why</em> the number is lower",
    text: "Pool liquidity, price impact and the exit gap, explained token by token.",
  },
  {
    file: "03-alarm.png",
    heading: "A loud alarm when <em>liquidity leaves</em>",
    text: "Rings over the lock screen, even when Exit is closed.",
  },
  {
    file: "04-alarms.png",
    heading: "Choose what <em>wakes you up</em>",
    text: "Liquidity drops and price dumps, per token, as loud as you want.",
  },
  {
    file: "05-exit.png",
    heading: "Sell in <em>one flow</em>",
    text: "A live Jupiter quote, then you approve in your own wallet.",
  },
  {
    file: "06-widget.png",
    heading: "Exit value on your <em>home screen</em>",
    text: "A widget with the estimated exit value and the weakest token.",
    // Cut from a home-screen screenshot, so the owner's other widgets and wallpaper stay out of the picture.
    widget: true,
  },
];

function dataUrl(file) {
  return `data:image/png;base64,${readFileSync(file).toString("base64")}`;
}

const storeCss = `
body{font-family:'Inter';color:${color.foreground};background:${roomBackground};position:relative}
em{font-style:normal;color:${color.accent}}
.glow{position:absolute;border-radius:50%;filter:blur(120px);background:${color.accent};opacity:.13}
.phone{position:absolute;border-radius:64px;padding:16px;background:#0b1328;border:2px solid ${color.border};
  box-shadow:0 40px 120px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.04)}
.phone img{display:block;width:100%;border-radius:50px}
.brand{display:flex;align-items:center;gap:14px;font-family:'InterBold';font-size:34px;letter-spacing:.5px}
.attribution{font-family:'Inter';color:${color.muted}}
`;

function captioned(shot, raw) {
  const width = 1080;
  const height = 1920;
  const phoneWidth = 820;
  const body = `
<div class="glow" style="width:700px;height:700px;left:190px;top:820px"></div>
<div style="position:absolute;left:84px;right:84px;top:96px">
  <div class="brand">${mark(40, color.accent)}Exit</div>
  <div style="font-family:'InterBold';font-size:76px;line-height:1.08;letter-spacing:-1.5px;margin-top:48px">${shot.heading}</div>
  <div style="font-size:38px;line-height:1.35;color:${color.muted};margin-top:28px">${shot.text}</div>
</div>
${
  shot.widget
    ? `<img src="${dataUrl(raw)}" style="position:absolute;width:940px;left:70px;top:900px;border-radius:64px;box-shadow:0 40px 120px rgba(0,0,0,.55)">
<div class="attribution" style="position:absolute;left:84px;right:84px;top:1490px;font-size:30px;text-align:center">Real widget on a Galaxy S23+, showing a public sample wallet</div>`
    : `<div class="phone" style="width:${phoneWidth}px;left:${(width - phoneWidth) / 2}px;top:640px"><img src="${dataUrl(raw)}"></div>`
}`;
  render(`docs/screenshots/store/${shot.file}`, width, height, body, {
    css: storeCss,
    background: color.background,
  });
}

function banner(raw) {
  const body = `
<div class="glow" style="width:520px;height:520px;left:760px;top:120px;opacity:.16"></div>
<div style="position:absolute;left:80px;top:0;bottom:0;width:600px;display:flex;flex-direction:column;justify-content:center">
  <div class="brand" style="font-size:44px;gap:18px">${mark(56, color.accent)}Exit</div>
  <div style="font-family:'InterBold';font-size:58px;line-height:1.08;letter-spacing:-1px;margin-top:36px">See what your tokens are <em>worth if you sell now</em></div>
  <div style="font-size:24px;line-height:1.4;color:${color.muted};margin-top:24px">Estimated exit value, a loud alarm when liquidity leaves, and a one-flow sale.</div>
  <div class="attribution" style="font-size:18px;margin-top:28px">Data by Coingecko API</div>
</div>
<div class="phone" style="width:330px;left:790px;top:56px;border-radius:44px;padding:10px"><img src="${dataUrl(raw)}" style="border-radius:35px"></div>`;
  render("docs/brand/banner-1200x600.png", 1200, 600, body, {
    css: storeCss,
    background: color.background,
  });
}

function featureGraphic() {
  const body = `
<div class="glow" style="width:420px;height:420px;left:600px;top:40px;opacity:.18"></div>
<div style="position:absolute;inset:0;display:flex;align-items:center;gap:72px;padding:0 90px">
  ${mark(220, color.accent)}
  <div>
    <div style="font-family:'InterBold';font-size:84px;letter-spacing:-1px">Exit</div>
    <div style="font-family:'InterMedium';font-size:34px;line-height:1.3;color:${color.muted};margin-top:12px;max-width:520px">What your tokens are <em>worth if you sell now</em></div>
  </div>
</div>`;
  render("docs/brand/feature-graphic-1024x500.png", 1024, 500, body, {
    css: storeCss,
    background: color.background,
  });
}

function store() {
  const rawDir = join(root, "docs/screenshots");
  const present = existsSync(rawDir) ? readdirSync(rawDir) : [];
  const missing = shots
    .filter((shot) => !present.includes(shot.file))
    .map((shot) => shot.file);
  if (missing.length > 0)
    throw new Error(
      `build-brand: phone screenshots missing in docs/screenshots: ${missing.join(", ")}`,
    );
  for (const shot of shots) captioned(shot, join(rawDir, shot.file));
  banner(join(rawDir, shots[0].file));
  featureGraphic();
}

try {
  if (what === "icons" || what === "all") icons();
  if (what === "store" || what === "all") store();
} finally {
  rmSync(work, { recursive: true, force: true });
}
