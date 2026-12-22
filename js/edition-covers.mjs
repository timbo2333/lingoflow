// Editions · Phase 2 geometric printing plates. Only numeric derivatives of the ID enter the SVG.
function hash(id) {
  let value = 2166136261;
  for (const char of id) value = Math.imul(value ^ char.codePointAt(0), 16777619);
  return value >>> 0;
}

const palette = [
  ["#dae4cd", "#1d4538", "#82986b", "#efad52"],
  ["#ffe0bf", "#613e3b", "#be6244", "#ffefc3"],
  ["#d6e3e6", "#203952", "#66849d", "#db6e3a"],
  ["#f0ddc8", "#473348", "#946e76", "#f6bb73"],
  ["#faf0d7", "#293f41", "#519381", "#da6244"],
  ["#e6deef", "#36334e", "#77759f", "#faecc6"],
  ["#efd998", "#402b24", "#aa542b", "#f8f0cc"],
  ["#d9e6df", "#1a444c", "#5c8781", "#fae4a7"]
];

function pattern(id) {
  const h = hash(id);
  const [bg, ink, mid, light] = palette[(h >>> 5) % palette.length];
  const offset = 30 + (h >>> 12) % 135;
  const y = (h >>> 22) % 37;
  const fig = [
    `<circle cx="${offset}" cy="58" r="32" fill="${light}"/><path d="M0 87 L45 47 92 74 140 33 200 72V160H0Z" fill="${mid}"/><path d="M0 110 Q48 40 117 90T220 72V160H0Z"/>`,
    `<rect y="22" width="200" height="148" fill="${mid}"/><circle cx="${offset}" cy="94" r="67"/><circle cx="${offset}" cy="94" r="41" fill="${light}"/><circle cx="${offset}" cy="94" r="18" fill="${ink}"/>`,
    `<path d="M20 160V70A80 67 0 0 1 180 70V160Z" fill="${mid}"/><path d="M63 160V80A51 52 0 0 1 165 80V160Z"/><path d="M96 160V78L142 51V160Z" fill="${light}"/>`,
    `<circle cx="${offset}" cy="47" r="30" fill="${light}"/><path d="M0 60Q100 130 200 40V160H0Z" fill="${mid}"/><path d="M0 105Q70 40 208 110V160H0Z"/>`,
    `<path d="M0 160V${y+37}L95 12V160Z" fill="${mid}"/><path d="M95 12L200 76V160H95Z"/><rect x="47" y="65" width="21" height="95" fill="${light}"/>`,
    `<circle cx="100" cy="81" r="74" fill="${mid}"/><path d="M0 157L100 25 200 157Z"/><path d="M100 25V157H53Z" fill="${light}"/>`,
    `<rect y="60" width="200" height="100" fill="${mid}"/>${Array.from({length:7},(_,j)=>`<path d="M${j*33-26} 160l56 -139h20l-56 139Z"/>`).join('')}`
  ][h % 7];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 156" fill="${ink}">${fig}<g opacity=".26" stroke="${light}" fill="none">${Array.from({length:9},(_,j)=>`<path d="M-10 ${128+j*4} Q${offset} ${54+y+j*6} 215 ${128+j*4}"/>`).join('')}</g></svg>`;
  return `--cloth:${bg};--type:${ink};--pattern:url('data:image/svg+xml,${encodeURIComponent(svg).replaceAll("'","%27")}')`;
}

export const firstBook = "lf-b001-five-more-minutes";
const art = new Map([
  [firstBook, "sunday"],
  ["lf-b002-last-train-home", "train"],
  ["lf-b003-weekend-without-plans", "ivory"],
  ["lf-r2-a1-quiet-morning", "dawn"],
  ["lf-b001-a-little-time-alone", "lake"],
  ["lf-b002-coffee-with-a-stranger", "coffee"]
]);

export function coverId(article) {
  return article.sourceType === "library" && article.sourceId?.startsWith("featured:")
    ? article.sourceId.slice(9) : article.id;
}

export function jacket(article, size = "small") {
  const id = coverId(article);
  const cover = document.createElement("span");
  cover.className = "edBook";
  cover.dataset.cover = id;
  cover.setAttribute("aria-hidden", "true");
  cover.style.cssText = pattern(id);
  const part = (name, text = "") => {
    const item = document.createElement("span");
    item.className = name;
    item.textContent = text;
    cover.append(item);
    return item;
  };
  const artwork = art.get(id);
  if (artwork) {
    const img = new Image();
    img.alt = "";
    img.loading = size === "small" ? "lazy" : "eager";
    img.decoding = "async";
    if (size === "lead") img.fetchPriority = "high";
    img.onload = () => { cover.dataset.art = artwork; };
    img.onerror = () => img.remove();
    const ext = ["coffee", "sunday"].includes(artwork) ? ".svg" : size === "small" ? "-sm.jpg" : ".jpg";
    img.src = new URL("../assets/editions/" + artwork + ext, import.meta.url);
    part("edCloth").append(img);
  }
  const title = article.titleEn || article.title || "未命名文章";
  part("edSeries", "LINGOFLOW　/　" + (article.level || (article.sourceType === "library" ? "ED" : "IN")));
  const heading = part("edName", title);
  heading.lang = "en";
  const longest = Math.max(...title.slice(0, 160).split(/\s+/).map(word => word.length));
  heading.style.fontSize = Math.max(5, Math.min(11.8, 82 / Math.sqrt(title.length * 3), 145 / longest)) + "cqw";
  part("edSubtitle", article.titleZh || (article.sourceType === "library" ? "精选阅读" : "私人藏书"));
  part("edMark").innerHTML = '<svg viewBox="0 0 36 36"><use href="#edSeal"/></svg>';
  return cover;
}

// The animation is a transient visual copy. Navigation and account checks run synchronously
// with the original click, never on an animation timer.
export function fadeCover(element) {
  if (!element?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { left, top, width, height } = element.getBoundingClientRect();
  if (!width || !height) return;
  document.querySelector(".edTurning")?.remove();
  const sheet = document.createElement("span");
  sheet.inert = true;
  sheet.setAttribute("aria-hidden", "true");
  sheet.append(element.cloneNode(true));
  sheet.classList.add("edTurning");
  Object.assign(sheet.style, { left:left+"px", top:top+"px", width:width+"px", height:height+"px" });
  document.body.append(sheet);
  try {
    const fade = sheet.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 310, easing: "cubic-bezier(.5,0,.76,.55)"
    });
    fade.onfinish = fade.oncancel = () => sheet.remove();
  } catch {
    sheet.remove(); // An optional transition must never block opening the article.
  }
}
