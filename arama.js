// Türkçe yazım ve klavye farklarını eşleştir.
const $ = (s) => document.querySelector(s);
const q = $("#q"),
  tips = $("#tips");
function norm(s) {
  return s
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
const ignore = new Set(
  "ruyada ruyamda ruyasinda ruya ruyam ruyada bir ben ve cok gormek gordum gormenin gormesi ne anlama gelir nasil yorumlanir nedir anlamini anlami tabiri neye isarettir".split(
    " ",
  ),
);
const words = (s) =>
  norm(s)
    .split(" ")
    .filter((w) => w && !ignore.has(w));
atlas.sort((a, b) => a.name.localeCompare(b.name, "tr"));
for (const x of atlas) {
  x.key = norm(x.name);
  x.aliases = x.keys.split(" ").map(norm);
  x.aliases.push(x.key);
}
function search(text) {
  const w = words(text),
    phrase = w.join(" ");
  if (!phrase) return [];
  const found = [];
  for (const x of atlas) {
    let score = 0,
      section = -1;
    if (phrase === x.key || norm(text) === norm(x.title)) score = 120;
    for (const k of x.aliases) {
      if (!k) continue;
      if (phrase === k) score = Math.max(score, 100);
      if (k.includes(" ") && (" " + phrase + " ").includes(" " + k + " "))
        score = Math.max(score, 95);
      if (w.includes(k)) score = Math.max(score, 65);
      if (k.length >= 4 && w.some((v) => v.startsWith(k)))
        score = Math.max(score, 46);
    }
    if (
      phrase.length >= 2 &&
      !atlas.some((a) => a.key === phrase) &&
      x.key.startsWith(phrase)
    )
      score = Math.max(score, 24);
    let best = 0;
    x.parts.forEach(([title], index) => {
      const keys = words(title);
      const shared = keys.filter((k) =>
        w.some(
          (v) =>
            k === v ||
            (k.length >= 4 && v.length >= 4 && k.slice(0, 4) === v.slice(0, 4)),
        ),
      ).length;
      if (
        norm(title) === phrase ||
        norm(text) === norm(title) ||
        (phrase.length > 5 && keys.join(" ") === phrase)
      ) {
        score = 150;
        section = index;
        best = 999;
      } else if (
        shared > best &&
        (shared >= 2 ||
          (shared === 1 &&
            score &&
            w.length > 1 &&
            keys.some(
              (k) => w.includes(k) && !x.aliases.includes(k) && k.length >= 4,
            )))
      ) {
        best = shared;
        section = index;
      }
    });
    if (best > 0 && best < 999) score += best * 12;
    if (score) found.push({ x, score, section });
  }
  return found.sort((a, b) => b.score - a.score);
}
function anchor(x, section = -1) {
  const a = document.createElement("a");
  a.href = "tabir/" + x.slug + ".html" + (section >= 0 ? "#s" + section : "");
  a.textContent = section >= 0 ? x.parts[section][0] : x.title;
  return a;
}
function hideTips() {
  tips.hidden = true;
}
q.oninput = () => {
  tips.replaceChildren();
  if (q.value.trim())
    for (const hit of search(q.value).slice(0, 5))
      tips.append(anchor(hit.x, hit.section));
  tips.hidden = !tips.children.length;
};
q.onfocus = q.oninput;
document.addEventListener("click", (e) => {
  if (!e.target.closest("#search")) hideTips();
});
$("#search").onfocusout = (e) => {
  if (!e.currentTarget.contains(e.relatedTarget)) hideTips();
};
$("#search").onkeydown = (e) => {
  if (e.key === "Escape") {
    hideTips();
    q.focus();
    hideTips();
  }
  if (["ArrowDown", "ArrowUp"].includes(e.key) && !tips.hidden) {
    e.preventDefault();
    const options = [q, ...tips.children],
      next =
        options.indexOf(document.activeElement) +
        (e.key === "ArrowDown" ? 1 : -1);
    options[(next + options.length) % options.length].focus();
  }
};
function show(text) {
  hideTips();
  const hits = search(text);
  $("#popular").hidden = true;
  $("#results").hidden = false;
  $("#label").textContent = hits.length
    ? "“" + text + "” için " + hits.length + " sonuç"
    : "Bu arama için tabir bulunamadı";
  const list = $("#list");
  list.replaceChildren();
  if (!hits.length)
    list.textContent =
      "Daha kısa bir ifade dene veya aşağıdaki sözlüğe göz at.";
  hits.forEach(({ x, section }) => {
    const a = anchor(x, section),
      title = a.textContent;
    a.innerHTML = "<small></small><h3></h3><p></p>";
    a.querySelector("small").textContent = x.cat + "  ·  " + x.name;
    a.querySelector("h3").textContent = title;
    a.querySelector("p").textContent =
      section >= 0 ? x.parts[section][1] : x.text;
    list.append(a);
  });
  const more = $("#external");
  const google = document.createElement("a");
  google.href =
    "https://www.google.com/search?q=" +
    encodeURIComponent(text + " rüya tabiri");
  google.target = "_blank";
  google.rel = "noopener noreferrer";
  google.textContent = "Google’da ara ↗";
  more.replaceChildren("Aradığını bulamadın mı? ", google);
  $("#results").scrollIntoView({ block: "start" });
}
$("#search").onsubmit = (e) => {
  e.preventDefault();
  if (!q.value.trim()) {
    location.hash = "sozluk";
    hideTips();
    $("#sozluk").scrollIntoView();
    return;
  }
  if (location.hash) history.replaceState(null, "", "#");
  show(q.value.trim());
};
// Kategori ve harf bağlantıları doğrudan paylaşılabilir.
function filter(parent, values, prefix, selected) {
  parent.replaceChildren();
  for (const val of ["Tümü", ...values]) {
    const a = document.createElement("a");
    a.href = val === "Tümü" ? "#sozluk" : "#" + prefix + "/" + val;
    a.textContent = val;
    if (val === selected) a.className = "selected";
    parent.append(a);
  }
}
function browse() {
  let hash = "";
  try {
    hash = decodeURIComponent(location.hash.slice(1));
  } catch {}
  let [mode, value] = hash.split("/");
  const category = mode === "kategori" ? value : null,
    letter = mode === "harf" ? value : null;
  const initial = (x) => x.name[0].toLocaleUpperCase("tr");
  filter(
    $("#cats"),
    new Set(atlas.map((x) => x.cat)),
    "kategori",
    category || (!letter ? "Tümü" : ""),
  );
  filter(
    $("#letters"),
    new Set(atlas.map(initial)),
    "harf",
    letter || (!category ? "Tümü" : ""),
  );
  const list = atlas.filter(
    (x) =>
      (!category || x.cat === category) && (!letter || initial(x) === letter),
  );
  $("#sozluk h2").textContent = category || "A’dan Z’ye rüya tabirleri";
  $("#directory").replaceChildren(...list.map((x) => anchor(x)));
  if (hash) {
    $("#results").hidden = true;
    $("#popular").hidden = false;
    hideTips();
    $(hash === "kategoriler" ? "#kategoriler" : "#sozluk").scrollIntoView();
  }
}
window.onhashchange = browse;
browse();
