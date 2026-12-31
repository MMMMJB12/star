// js/app.js
const CART_KEY = "star_game_cart_v1";

function getCatalogItems() {
  if (typeof getActiveCatalog === "function") return getActiveCatalog();
  return typeof GAMES_CATALOG !== "undefined" ? GAMES_CATALOG : [];
}

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartBadges();
}

function addGameToCart(gameId, selectedPlatform) {
  const catalog = getCatalogItems();
  const game = catalog.find((g) => g.id === gameId);
  if (!game) return false;
  const platform = selectedPlatform || game.platforms[0] || "PS4";
  const cart = getCart();
  const exists = cart.some((item) => item.id === game.id && item.platform === platform);
  if (exists) return false;
  cart.push({
    id: game.id,
    titleEn: game.titleEn,
    titleAr: game.titleAr,
    genre: game.genre,
    platform
  });
  saveCart(cart);
  return true;
}

function removeCartIndex(index) {
  const cart = getCart();
  cart.splice(index, 1);
  saveCart(cart);
}

function changeCartPlatform(index, newPlatform) {
  const cart = getCart();
  if (!cart[index]) return;
  cart[index].platform = newPlatform;
  saveCart(cart);
}

function updateCartBadges() {
  const count = getCart().length;
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = String(count);
  });
}

function normalizeWaPhone(localPhone) {
  const digits = String(localPhone || "").replace(/\D/g, "");
  if (digits.startsWith("07")) return "964" + digits.slice(1);
  return digits || "9647840022295";
}

function buildWhatsAppMessage({ customerName, phone, notes, items }) {
  const groupBy = (plat) =>
    items
      .filter((i) => i.platform === plat)
      .map((i) => `- ${i.titleEn} (${i.titleAr})`);

  const ps5List = groupBy("PS5");
  const ps4List = groupBy("PS4");
  const ps3List = groupBy("PS3");

  const lines = [
    "طلب ألعاب جديد 🎮",
    `اسم المحل: ${STORE_CONFIG.brandName}`,
    `اسم الزبون: ${customerName || "غير محدد"}`
  ];

  if (phone) lines.push(`رقم الزبون: ${phone}`);

  lines.push("الألعاب المطلوبة:");
  lines.push("🎮 PS5:");
  lines.push(...(ps5List.length ? ps5List : ["- لا يوجد"]));
  lines.push("🎮 PS4:");
  lines.push(...(ps4List.length ? ps4List : ["- لا يوجد"]));
  lines.push("🎮 PS3:");
  lines.push(...(ps3List.length ? ps3List : ["- لا يوجد"]));
  lines.push(`ملاحظات الزبون: ${notes || "لا توجد"}`);
  lines.push(`اسم المحل: ${STORE_CONFIG.shortArabicName}`);
  lines.push(`رقم واتساب المحل: ${STORE_CONFIG.whatsapp}`);

  return lines.join("\n");
}

function getWhatsAppUrl(message) {
  const intlPhone = normalizeWaPhone(STORE_CONFIG.whatsapp);
  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
}

function fallbackCoverSvg(title) {
  const safe = encodeURIComponent(title.slice(0, 26));
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="450" height="600" viewBox="0 0 450 600"><rect width="450" height="600" fill="%23140f24"/><text x="50%" y="50%" fill="%23c084fc" font-family="sans-serif" font-size="22" text-anchor="middle">${safe}</text></svg>`;
}

document.addEventListener("DOMContentLoaded", () => {
  updateCartBadges();
  const waFloat = document.getElementById("floatingWhatsApp");
  if (waFloat) {
    waFloat.href = `https://wa.me/${normalizeWaPhone(STORE_CONFIG.whatsapp)}`;
  }
});
