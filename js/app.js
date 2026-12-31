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
  window.StarSFX?.play("remove");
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
  const platformsOrder = ["PS5", "PS4", "PS3"];
  const totalGB = items.reduce(
    (sum, i) => sum + (Number(i.sizeGB) || (typeof estimateGameSizeGB === "function" ? estimateGameSizeGB(i, i.platform) : 0)),
    0
  );

  const lines = [
    "طلب ألعاب جديد 🎮",
    `اسم المحل: ${STORE_CONFIG.brandName}`,
    `اسم الزبون: ${customerName || "غير محدد"}`
  ];

  if (phone) lines.push(`رقم الزبون: ${phone}`);

  lines.push("الألعاب المطلوبة:");
  platformsOrder.forEach((plat) => {
    const platItems = items.filter((i) => i.platform === plat);
    if (!platItems.length) return;
    lines.push(`🎮 ${plat}:`);
    platItems.forEach((i) => {
      const sz = i.sizeGB || (typeof estimateGameSizeGB === "function" ? estimateGameSizeGB(i, i.platform) : 0);
      lines.push(`- ${i.titleEn} (${i.titleAr})${sz ? ` [${sz} GB]` : ""}`);
    });
  });

  if (totalGB > 0) lines.push(`المجموع التقريبي للحجم: ${Math.round(totalGB)} GB`);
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


// === COMPACT FLOATING STORAGE CALCULATOR ===
const STORAGE_LIMIT_KEY = "star_storage_limit_gb_v1";

function estimateGameSizeGB(game, platform) {
  if (typeof game?.sizeGB === "number" && game.sizeGB > 0) return game.sizeGB;
  const name = String(game?.titleEn || "").toLowerCase();
  const plat = String(platform || (game?.platforms && game.platforms[0]) || "PS4").toUpperCase();

  // Known big titles
  if (/red dead redemption 2|call of duty.*(warfare|cold war|vanguard|black ops iii|black ops 6)|gta\s*vi/.test(name)) return 105;
  if (/the last of us part 2|god of war ragnarok|elden ring|cyberpunk|siperpank|assassins creed valhalla|ghost of tsushima/.test(name)) return 75;
  if (/gta\s*v|grand theft auto v|spider-man|days gone|horizon zero dawn|fifa|efootball|pes 202|nba 2k|mortal kombat 11|death stranding|uncharted 4|witcher 3/.test(name)) return 52;
  if (/resident evil|far cry|batman|battlefield|mafia|watch dogs|sekiro|dark souls|detroit|devil may cry|it takes two|crash|sonic|naruto|dragon ball/.test(name)) return 32;
  if (/minecraft|limbo|inside|cuphead|unravel|rayman|stray|among/.test(name)) return 6;

  // Fallback by platform
  if (plat === "PS3") return 11;
  if (plat === "PS5") return 48;
  return 28;
}

function getStorageLimitGB() {
  const val = parseFloat(localStorage.getItem(STORAGE_LIMIT_KEY) || "500");
  return Number.isFinite(val) && val > 0 ? val : 500;
}

function setStorageLimitGB(gb) {
  const num = Math.max(50, Math.min(8000, parseFloat(gb) || 500));
  localStorage.setItem(STORAGE_LIMIT_KEY, String(num));
  updateFloatingStorageBar();
}

function getCartTotalSizeGB() {
  return getCart().reduce((sum, item) => sum + (Number(item.sizeGB) || estimateGameSizeGB(item, item.platform)), 0);
}

function updateFloatingStorageBar() {
  const bar = document.getElementById("storageFloatBar");
  if (!bar) return;
  const cart = getCart();
  const used = getCartTotalSizeGB();
  const limit = getStorageLimitGB();
  const remain = Math.max(0, limit - used);
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const over = used > limit;

  bar.classList.toggle("is-over", over);
  bar.querySelector("[data-sf-count]").textContent = String(cart.length);
  bar.querySelector("[data-sf-used]").textContent = `${Math.round(used)} GB`;
  bar.querySelector("[data-sf-remain]").textContent = over ? `تجاوز ${Math.round(used - limit)} GB` : `متبقي ${Math.round(remain)} GB`;
  bar.querySelector("[data-sf-fill]").style.width = `${pct}%`;

  const sel = bar.querySelector("[data-sf-limit]");
  if (sel && String(sel.value) !== String(limit)) sel.value = String(limit);
}

function mountFloatingStorageBar() {
  if (document.getElementById("storageFloatBar")) return;
  const bar = document.createElement("aside");
  bar.id = "storageFloatBar";
  bar.className = "storage-float-bar";
  bar.innerHTML = `
    <div class="sf-main">
      <div class="sf-row">
        <span class="sf-title">💾 الذاكرة (<b data-sf-count>0</b>)</span>
        <span class="sf-used" data-sf-used>0 GB</span>
        <span class="sf-sep">/</span>
        <select class="sf-limit" data-sf-limit aria-label="حجم الهارد">
          <option value="250">250 GB</option>
          <option value="500">500 GB</option>
          <option value="1000">1 TB</option>
          <option value="2000">2 TB</option>
        </select>
        <span class="sf-remain" data-sf-remain>متبقي 500 GB</span>
      </div>
      <div class="sf-track"><div class="sf-fill" data-sf-fill style="width:0%"></div></div>
    </div>
    <button type="button" class="sf-toggle" aria-label="تصغير أو تكبير">−</button>
  `;
  document.body.appendChild(bar);

  const sel = bar.querySelector("[data-sf-limit]");
  sel.addEventListener("change", () => setStorageLimitGB(sel.value));

  const toggleBtn = bar.querySelector(".sf-toggle");
  toggleBtn.addEventListener("click", () => {
    const collapsed = bar.classList.toggle("is-collapsed");
    toggleBtn.textContent = collapsed ? "💾" : "−";
  });

  updateFloatingStorageBar();
}

// Hook into existing cart save + DOMContentLoaded
const _origSaveCart = saveCart;
saveCart = function(items) {
  _origSaveCart(items);
  updateFloatingStorageBar();
};

const _origAddGameToCart = addGameToCart;
addGameToCart = function(gameId, selectedPlatform) {
  const catalog = getCatalogItems();
  const game = catalog.find((g) => g.id === gameId);
  if (!game) return false;
  const platform = selectedPlatform || game.platforms[0] || "PS4";
  const cart = getCart();
  const exists = cart.some((item) => item.id === game.id && item.platform === platform);
  if (exists) return false;
  const sizeGB = estimateGameSizeGB(game, platform);
  cart.push({
    id: game.id,
    titleEn: game.titleEn,
    titleAr: game.titleAr,
    genre: game.genre,
    platform,
    sizeGB
  });
  saveCart(cart);
  window.StarSFX?.play("add");
  return true;
};

document.addEventListener("DOMContentLoaded", () => {
  mountFloatingStorageBar();
});
