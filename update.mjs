// Обновляет prices.json ценами с catalog.onliner.by (минимальная цена, BYN)
// Позиция в items.json: {"url":"https://catalog.onliner.by/cpu/amd/rzn55600x"} ИЛИ {"name":..,"query":..,"key":..}
import fs from "node:fs";
const items = JSON.parse(fs.readFileSync("items.json", "utf8"));
const db = JSON.parse(fs.readFileSync("prices.json", "utf8"));
const H = { "User-Agent": "Mozilla/5.0 (price-tracker)", "Accept": "application/json" };
const API = "https://catalog.onliner.by/sdapi/catalog.api";
const DAY = 864e5;
const CAT = { cpu: "Процессор", motherboards: "Материнская плата", videocard: "Видеокарта", dram: "ОЗУ", ssd: "SSD", hdd: "HDD",
  powersupply: "Блок питания", chassis: "Корпус", fan: "Охлаждение", cpucooler: "Охлаждение" };
const tok = s => String(s).toLowerCase().split(/[^a-z0-9а-я]+/).filter(Boolean);
const priceOf = p => parseFloat(p?.prices?.price_min?.amount);
const titleOf = p => p?.full_name || p?.name || p?.extended_name || "";
const segs = it => { try { return it.url ? new URL(it.url).pathname.split("/").filter(Boolean) : []; } catch { return []; } };
const get = async u => { const r = await fetch(u, { headers: H }); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); };
const isMatch = (q, title) => { const t = new Set(tok(title));
  return q.filter(w => /\d/.test(w)).every(w => t.has(w)) && q.filter(w => t.has(w)).length / q.length >= 0.7; };

for (const it of items) {
  const s = segs(it), key = it.key || s[2] || "", id = it.id || key || tok(it.query || it.name).join("-");
  const label = it.name || key || it.query;
  const cat = it.category || CAT[s[0]] || "";
  try {
    let p = null, card = null;
    if (key) {
      try { // 1) карточка товара напрямую
        const j = await get(API + "/products/" + encodeURIComponent(key));
        card = j; if (priceOf(j) > 0) p = j;
        else console.log("   (карточка: поля " + Object.keys(j).slice(0, 12).join(",") + ")");
      } catch (e) { console.log("   карточка:", e.message); }
      if (!p) { // 2) поиск по ключу/названию, берём товар с этим ключом
        try {
          const list = (await get(API + "/search/products?query=" + encodeURIComponent(it.query || it.name || key))).products || [];
          const x = list.find(x => x.key === key) || (await get(API + "/search/products?query=" + encodeURIComponent(key))).products?.find(x => x.key === key);
          if (x) { card = card && titleOf(card) ? card : x; if (priceOf(x) > 0) p = x; }
        } catch (e) { console.log("   поиск:", e.message); }
      }
    } else { // без ключа — подбор по названию
      const list = (await get(API + "/search/products?query=" + encodeURIComponent(it.query))).products || [];
      const q = tok(it.query), sc = x => { const t = new Set(tok(titleOf(x))); return q.filter(w => t.has(w)).length / q.length; };
      const c = list.filter(x => isMatch(q, titleOf(x)));
      p = c.filter(x => priceOf(x) > 0).sort((a, b) => sc(b) - sc(a) || tok(titleOf(a)).length - tok(titleOf(b)).length)[0] || null;
      card = p || c[0] || null;
      const old = db.items[id];
      if (!p && !c.length && old && !isMatch(q, old.title || "")) { delete db.items[id]; console.log("   (удалены неверные старые данные)"); }
    }
    const title = titleOf(p || card) || label;
    if (!p && !card) { console.log(`[${label}] ✗ товар не найден`); continue; }
    let rec = db.items[id];
    if (!rec || (rec.title && title && rec.title !== title)) rec = db.items[id] = { history: [] };
    rec.title = title; rec.category = cat || rec.category || "";
    rec.url = it.url || (p || card)?.html_url || rec.url || "";
    if (!p) { console.log(`[${label}] ✗ товар есть, но предложений магазинов нет (нет в продаже)`); continue; }
    const price = priceOf(p);
    rec.offers = p.prices?.offers?.count;
    const last = rec.history.at(-1);
    if (!last || last[1] !== price || Date.now() - last[0] > DAY) rec.history.push([Date.now(), price]);
    console.log(`[${label}] ✓ ${title} → ${price}`);
  } catch (e) { console.log(`[${label}] ошибка:`, e.message); }
  await new Promise(r => setTimeout(r, 1500));
}
db.updated = Date.now();
fs.writeFileSync("prices.json", JSON.stringify(db));
