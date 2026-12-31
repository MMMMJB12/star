// js/catalog-manager.js
const CATALOG_OVERRIDE_KEY = "star_game_catalog_override_v1";
const VALID_PLATFORMS = new Set(["PS5", "PS4", "PS3"]);

function getActiveCatalog() {
  try {
    const raw = localStorage.getItem(CATALOG_OVERRIDE_KEY);
    if (!raw) return GAMES_CATALOG;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : GAMES_CATALOG;
  } catch {
    return GAMES_CATALOG;
  }
}

function validateCatalogJson(data) {
  if (!Array.isArray(data)) {
    return { ok: false, error: "يجب أن يكون ملف JSON عبارة عن مصفوفة ألعاب [...]." };
  }
  for (let i = 0; i < data.length; i++) {
    const g = data[i];
    if (!g || typeof g !== "object") {
      return { ok: false, error: `العنصر رقم ${i + 1} غير صالح.` };
    }
    if (!g.id || typeof g.id !== "string") {
      return { ok: false, error: `العنصر رقم ${i + 1} يفتقر إلى حقل id نصي.` };
    }
    if (!g.titleEn && !g.titleAr) {
      return { ok: false, error: `اللعبة (${g.id}) تحتاج إلى titleEn أو titleAr.` };
    }
    if (!Array.isArray(g.platforms) || !g.platforms.length) {
      return { ok: false, error: `اللعبة (${g.id}) تحتاج إلى مصفوفة platforms.` };
    }
    const invalidPlat = g.platforms.find((p) => !VALID_PLATFORMS.has(p));
    if (invalidPlat) {
      return { ok: false, error: `جهاز غير مدعوم (${invalidPlat}) في اللعبة ${g.id}.` };
    }
  }
  return { ok: true, items: data };
}

function exportCatalogJsonFile(filename = "star-game-center-catalog.json") {
  const catalog = getActiveCatalog();
  const blob = new Blob([JSON.stringify(catalog, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function importCatalogFromText(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: "صيغة JSON غير صحيحة؛ تأكد من الفواصل وعلامات التنصيس." };
  }

  const check = validateCatalogJson(parsed);
  if (!check.ok) return check;

  const normalized = check.items.map((g) => ({
    id: g.id.trim(),
    titleEn: (g.titleEn || g.titleAr).trim(),
    titleAr: (g.titleAr || g.titleEn).trim(),
    genre: (g.genre || "عام").trim(),
    platforms: [...new Set(g.platforms)],
    cover: (g.cover || "").trim()
  }));

  localStorage.setItem(CATALOG_OVERRIDE_KEY, JSON.stringify(normalized));
  return { ok: true, count: normalized.length };
}

function resetCatalogOverride() {
  localStorage.removeItem(CATALOG_OVERRIDE_KEY);
}

function buildGamesDataJsSnippet() {
  const catalog = getActiveCatalog();
  return `const GAMES_CATALOG = ${JSON.stringify(catalog, null, 2)};`;
}
