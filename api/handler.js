// src/server/app.ts
import crypto2 from "node:crypto";
import dotenv from "dotenv";
import express4 from "express";

// src/server/adminRoutes.ts
import express2 from "express";

// src/lib/dashboardNav.ts
var DASHBOARD_SECTIONS = [
  {
    id: "home",
    label: "Home",
    subtitle: "Dashboard",
    group: "main",
    description: "Overview of your rulf.pro balance, orders, deposits, and support activity.",
    emptyTitle: "No recent activity yet",
    emptyDescription: "Orders, deposits, and account updates will appear here once you get started.",
    primaryActionLabel: "Buy Cards",
    primaryActionTarget: "buy-cards"
  },
  {
    id: "buy-cards",
    label: "Buy Cards",
    subtitle: "Buy Cards",
    group: "main",
    description: "Purchase credit cards from available bases",
    emptyTitle: "Catalog is not populated yet",
    emptyDescription: "Connect your storefront inventory to list items, pricing, and availability here.",
    primaryActionLabel: "Back to Dashboard",
    primaryActionTarget: "home"
  },
  {
    id: "buy-logs",
    label: "Buy Logs",
    subtitle: "Buy Logs",
    group: "main",
    description: "Browse verified log listings and storefront bundles available on rulf.pro.",
    emptyTitle: "Catalog is not populated yet",
    emptyDescription: "Connect your storefront inventory to list logs, pricing, and availability here.",
    primaryActionLabel: "View Orders",
    primaryActionTarget: "orders"
  },
  {
    id: "deposit",
    label: "Deposit",
    subtitle: "Deposit Funds",
    group: "wallet",
    description: "Add funds to your rulf.pro account balance using configured payment methods.",
    emptyTitle: "Payments are not connected yet",
    emptyDescription: "No deposit processors are active in this shell yet. Your current balance is $0.00.",
    primaryActionLabel: "View My Deposits",
    primaryActionTarget: "my-deposits"
  },
  {
    id: "my-deposits",
    label: "My Deposits",
    subtitle: "Deposit History",
    group: "wallet",
    description: "Track completed, pending, and archived balance top-ups.",
    emptyTitle: "No deposits recorded",
    emptyDescription: "Every confirmed deposit and invoice reference will show up in this table.",
    primaryActionLabel: "Go to Deposit",
    primaryActionTarget: "deposit"
  },
  {
    id: "referral",
    label: "Referral",
    subtitle: "Referral Program",
    group: "wallet",
    description: "Invite friends and earn rewards",
    emptyTitle: "Referral tracking ready",
    emptyDescription: "Invite links and commission summaries will appear here once referrals are enabled.",
    primaryActionLabel: "Back to Dashboard",
    primaryActionTarget: "home"
  },
  {
    id: "redeem-code",
    label: "Redeem Code",
    subtitle: "Redeem Code",
    group: "wallet",
    description: "Redeem a one-time code to credit your balance",
    emptyTitle: "Voucher redemption is ready",
    emptyDescription: "Connect a server-side code issuer to validate and credit gift codes.",
    primaryActionLabel: "Back to Dashboard",
    primaryActionTarget: "home"
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    subtitle: "Leaderboard",
    group: "wallet",
    description: "Deposit rankings \xB7 Monday 00:00 UTC \u2192 next Monday (UTC)",
    emptyTitle: "No rankings posted yet",
    emptyDescription: "Rankings appear here once verified member activity is recorded.",
    primaryActionLabel: "Back to Dashboard",
    primaryActionTarget: "home"
  },
  {
    id: "orders",
    label: "Orders",
    subtitle: "My Orders",
    group: "orders",
    description: "View your purchase history",
    emptyTitle: "No orders yet",
    emptyDescription: "When you place an order on rulf.pro, its receipt and status will appear here.",
    primaryActionLabel: "Buy Cards",
    primaryActionTarget: "buy-cards"
  },
  {
    id: "my-tickets",
    label: "My Tickets",
    subtitle: "Support / Tickets",
    group: "support",
    description: "View and track all your support tickets",
    emptyTitle: "No support tickets yet",
    emptyDescription: "Need help with your account or an order? Open a new ticket to reach support.",
    primaryActionLabel: "Create Ticket",
    primaryActionTarget: "create-ticket"
  },
  {
    id: "create-ticket",
    label: "Create Ticket",
    subtitle: "Support / New Ticket",
    group: "support",
    description: "Create a new support ticket",
    emptyTitle: "Ticket submission ready",
    emptyDescription: "Support intake form can be connected directly to your ticketing backend or Firestore.",
    primaryActionLabel: "View My Tickets",
    primaryActionTarget: "my-tickets"
  },
  {
    id: "apply-partner",
    label: "Apply Seller / Reseller",
    subtitle: "Seller & Reseller",
    group: "partner",
    description: "Apply below. An admin must approve before you can stock cards or use the reseller API. You can apply for both roles separately.",
    emptyTitle: "No applications yet.",
    emptyDescription: "Submit a seller or reseller application above to track its review status here.",
    primaryActionLabel: "Back to Dashboard",
    primaryActionTarget: "home"
  },
  {
    id: "account-settings",
    label: "Account Settings",
    subtitle: "Account Management",
    group: "account",
    description: "Manage your recovery email, password, and account deletion settings.",
    emptyTitle: "",
    emptyDescription: ""
  },
  {
    id: "admin",
    label: "Admin Panel",
    subtitle: "Admin Panel",
    group: "admin",
    description: "Manage redeem codes, partner applications, tickets, card inventory, orders, leaderboard, and deletion requests.",
    emptyTitle: "Admin Access Required",
    emptyDescription: "Sign in with an authorized administrator account to access operations."
  },
  {
    id: "community",
    label: "Join Telegram",
    subtitle: "Telegram",
    description: "Connect with the rulf.pro Telegram channel for updates and announcements.",
    emptyTitle: "Telegram link not configured",
    emptyDescription: "Add your official Telegram invite link to connect members directly.",
    primaryActionLabel: "Back to Dashboard",
    primaryActionTarget: "home"
  }
];
var SECTION_MAP = new Map(
  DASHBOARD_SECTIONS.map((s) => [s.id, s])
);

// src/lib/leaderboard.ts
function maskLeaderboardIdentity(raw) {
  const trimmed = (raw ?? "").trim().toLowerCase();
  if (!trimmed || trimmed.endsWith("@users.rulf.fo")) {
    return "***";
  }
  const atIdx = trimmed.indexOf("@");
  if (atIdx <= 0) {
    return "***";
  }
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  if (!domain) {
    return "***";
  }
  const prefix = local.slice(0, Math.min(3, local.length));
  return `${prefix}***@${domain}`;
}
function formatUtcDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function getUtcLeaderboardWeekRange(now = /* @__PURE__ */ new Date()) {
  const utcDay = now.getUTCDay();
  const daysSinceMonday = (utcDay + 6) % 7;
  const mondayUtc = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() - daysSinceMonday
    )
  );
  const nextMondayUtc = new Date(
    Date.UTC(
      mondayUtc.getUTCFullYear(),
      mondayUtc.getUTCMonth(),
      mondayUtc.getUTCDate() + 7
    )
  );
  const startDate = formatUtcDate(mondayUtc);
  const endDate = formatUtcDate(nextMondayUtc);
  return {
    startDate,
    endDate,
    label: `${startDate} \u2192 ${endDate} UTC`
  };
}

// src/lib/admin.ts
var MAX_BULK_REDEEM_CODES = 100;
var MAX_BULK_CARDS = 250;
var DEFAULT_SITE_SETTINGS = {
  paymentMethods: {
    wallet: { enabled: true, handle: "", minDeposit: 0, feePercent: 0 },
    cashapp: { enabled: false, handle: "", minDeposit: 10, feePercent: 0 },
    venmo: { enabled: false, handle: "", minDeposit: 10, feePercent: 0 },
    zelle: { enabled: false, handle: "", minDeposit: 20, feePercent: 0 },
    chime: { enabled: false, handle: "", minDeposit: 15, feePercent: 0 },
    paypal: { enabled: false, handle: "", minDeposit: 15, feePercent: 0 },
    crypto: { enabled: true, handle: "", minDeposit: 15, feePercent: 0 },
    telegramStars: { enabled: false, handle: "", minDeposit: 5, feePercent: 0 }
  },
  featureVisibility: {
    ranks: true,
    logsShop: true,
    cards: true,
    cardChecker: true,
    becomeReseller: true,
    redeemCode: true,
    supportTickets: true
  },
  updatedAt: ""
};
function validateAnnouncementInput(input) {
  const message = input.message.trim();
  const link = input.link.trim();
  const bannerColor = input.bannerColor.trim();
  if (!message) {
    return { valid: false, error: "Announcement message is required." };
  }
  if (message.length > 300) {
    return { valid: false, error: "Message must be 300 characters or fewer." };
  }
  if (link.length > 300) {
    return { valid: false, error: "Link must be 300 characters or fewer." };
  }
  if (link && !/^(https?:\/\/|\/)/i.test(link)) {
    return {
      valid: false,
      error: "Link must start with https://, http://, or /."
    };
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(bannerColor)) {
    return {
      valid: false,
      error: "Banner color must be a valid 6-digit hex code (e.g. #be123c)."
    };
  }
  return { valid: true, message, link, bannerColor: bannerColor.toLowerCase() };
}
function validateDiscountCodeInput(input) {
  const code = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9-]{4,32}$/.test(code)) {
    return {
      valid: false,
      error: "Code must be 4-32 characters using A-Z, 0-9, or hyphens."
    };
  }
  const value = Number.parseFloat(input.value);
  if (!Number.isFinite(value) || value <= 0) {
    return { valid: false, error: "Discount value must be greater than 0." };
  }
  if (input.type === "percent" && value > 100) {
    return { valid: false, error: "Percentage discount cannot exceed 100%." };
  }
  if (input.type === "fixed" && value > 1e4) {
    return { valid: false, error: "Fixed discount cannot exceed $10,000." };
  }
  const minOrder = Number.parseFloat(input.minOrder || "0");
  if (!Number.isFinite(minOrder) || minOrder < 0 || minOrder > 1e5) {
    return { valid: false, error: "Minimum order must be $0 or higher." };
  }
  const maxUses = Number.parseInt(input.maxUses || "1", 10);
  if (!Number.isFinite(maxUses) || maxUses < 1 || maxUses > 1e5) {
    return { valid: false, error: "Max uses must be between 1 and 100,000." };
  }
  const expiresAt = input.expiresAt.trim();
  if (expiresAt.length > 40) {
    return { valid: false, error: "Expiry date is invalid." };
  }
  return {
    valid: true,
    code,
    type: input.type,
    value: Number(value.toFixed(2)),
    minOrder: Number(minOrder.toFixed(2)),
    maxUses,
    expiresAt
  };
}
function validateBulkRedeemCodeCreateInput(input) {
  const uniqueCodes = Array.from(
    new Set(input.codes.map((c) => c.trim().toUpperCase()).filter(Boolean))
  );
  if (uniqueCodes.length === 0) {
    return { valid: false, message: "Provide at least one code to generate." };
  }
  if (uniqueCodes.length > MAX_BULK_REDEEM_CODES) {
    return {
      valid: false,
      message: `Bulk generation is limited to ${MAX_BULK_REDEEM_CODES} codes per batch.`
    };
  }
  for (const code of uniqueCodes) {
    if (!/^[A-Z0-9-]{4,32}$/.test(code)) {
      return {
        valid: false,
        message: `Invalid code "${code}". Codes must be 4-32 characters (A-Z, 0-9, or hyphens).`
      };
    }
  }
  const parsedAmount = Number.parseFloat(input.amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 5e4) {
    return {
      valid: false,
      message: "Amount must be a positive USD value."
    };
  }
  return {
    valid: true,
    normalizedCodes: uniqueCodes,
    parsedAmount: Number(parsedAmount.toFixed(2))
  };
}
function formatMaskedLeaderboardDisplay(input) {
  const maskedEmail = maskLeaderboardIdentity(input.email);
  if (maskedEmail !== "***") {
    return maskedEmail;
  }
  const cleanUser = (input.username ?? "").trim();
  if (cleanUser.length >= 2) {
    return `${cleanUser.slice(0, Math.min(3, cleanUser.length))}***`;
  }
  return "***";
}
function aggregateDepositsForLeaderboard(deposits, weekStart, vipByUid) {
  const grouped = /* @__PURE__ */ new Map();
  for (const dep of deposits) {
    if (dep.status !== "confirmed" || dep.weekStart !== weekStart) continue;
    if (!Number.isFinite(dep.amount) || dep.amount <= 0) continue;
    const prev = grouped.get(dep.ownerId);
    if (prev) {
      prev.weeklyDeposits = Number((prev.weeklyDeposits + dep.amount).toFixed(2));
      if (dep.userDisplay && dep.userDisplay !== "***") {
        prev.userDisplay = dep.userDisplay;
      }
    } else {
      grouped.set(dep.ownerId, {
        ownerId: dep.ownerId,
        userDisplay: dep.userDisplay || "***",
        weeklyDeposits: Number(dep.amount.toFixed(2))
      });
    }
  }
  return Array.from(grouped.values()).map((item) => ({
    entryId: `${weekStart}_${item.ownerId}`,
    ownerId: item.ownerId,
    weekStart,
    userDisplay: item.userDisplay,
    weeklyDeposits: item.weeklyDeposits,
    isVip: vipByUid.get(item.ownerId) ?? false
  }));
}
function validateNewCardListingInput(input) {
  const last4 = input.last4.trim();
  const bin = input.bin.trim();
  const baseName = input.baseName.trim();
  const parsedPrice = Number.parseFloat(input.pricePerCard);
  if (!/^\d{4}$/.test(last4)) {
    return { valid: false, message: "Last 4 digits must be exactly 4 numbers." };
  }
  if (!/^\d{6,8}$/.test(bin)) {
    return { valid: false, message: "BIN must be 6 to 8 digits." };
  }
  if (!input.brand.trim() || !input.type.trim() || !input.level.trim()) {
    return { valid: false, message: "Brand, type, and level are required." };
  }
  if (!input.issuer.trim()) {
    return { valid: false, message: "Issuer is required." };
  }
  if (!input.country.trim() || !input.city.trim()) {
    return { valid: false, message: "Country and city are required." };
  }
  if (!baseName) {
    return { valid: false, message: "Base name is required." };
  }
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > 1e4) {
    return {
      valid: false,
      message: "Price per card must be a positive USD amount."
    };
  }
  return { valid: true, parsedPrice };
}
function validateCardBaseName(rawName) {
  const normalizedName = rawName.trim();
  if (!normalizedName) {
    return { valid: false, message: "Base name is required." };
  }
  if (normalizedName.length > 160) {
    return {
      valid: false,
      message: "Base name must be 160 characters or fewer."
    };
  }
  return { valid: true, normalizedName };
}
function validateRedeemCodeCreateInput(input) {
  const normalizedCode = input.code.trim().toUpperCase();
  const parsedAmount = Number.parseFloat(input.amount);
  if (!/^[A-Z0-9-]{4,32}$/.test(normalizedCode)) {
    return {
      valid: false,
      message: "Code must be 4-32 characters using A-Z, 0-9, or hyphens."
    };
  }
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 5e4) {
    return {
      valid: false,
      message: "Amount must be a positive USD value."
    };
  }
  return { valid: true, normalizedCode, parsedAmount };
}

// src/lib/buyLogs.ts
var LOG_LIMITS = {
  categoryNameMax: 60,
  categorySlugMax: 60,
  productTitleMax: 120,
  cardLabelMax: 32,
  subtitleMax: 160,
  descriptionMax: 1e3,
  imageUrlMax: 500,
  badgeTextMax: 32,
  deliveryNoteMax: 500,
  deliveryContentMax: 4e3,
  heroTitleMax: 40,
  heroSubtitleMax: 140,
  watermarkMax: 24,
  sectionTitleMax: 60,
  telegramUrlMax: 300,
  maxPrice: 1e5,
  maxStock: 1e6,
  maxQuantityPerOrder: 100,
  maxSortOrder: 9999
};
var HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
var SLUG_PATTERN = /^[a-z0-9-]+$/;
var SAFE_URL_PATTERN = /^https?:\/\/.+/i;
var DEFAULT_LOGS_STORE_CONFIG = {
  heroTitle: "RULF.PRO",
  heroSubtitle: "Providing high quality logs since 2022.",
  watermarkPrefix: "rulf",
  watermarkSuffix: ".pro",
  hotSectionTitle: "Hot Products",
  gridSectionTitle: "Browse Catalog",
  telegramUrl: "",
  showFloatingSupport: true,
  showBackToTop: true,
  updatedAt: ""
};
function slugifyCategoryName(name) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, LOG_LIMITS.categorySlugMax);
}
function formatLogPrice(price) {
  const safe = Number.isFinite(price) ? Math.max(0, price) : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(safe);
}
function validateLogCategoryInput(input) {
  const name = input.name.trim();
  if (!name) return { valid: false, error: "Category name is required." };
  if (name.length > LOG_LIMITS.categoryNameMax) {
    return {
      valid: false,
      error: `Category name must be ${LOG_LIMITS.categoryNameMax} characters or fewer.`
    };
  }
  const slug = slugifyCategoryName(name);
  if (!slug || !SLUG_PATTERN.test(slug)) {
    return {
      valid: false,
      error: "Category name must contain letters or numbers."
    };
  }
  const parsedSort = Number(input.sortOrder ?? 0);
  const sortOrder = Number.isFinite(parsedSort) ? Math.max(0, Math.min(LOG_LIMITS.maxSortOrder, Math.round(parsedSort))) : 0;
  return { valid: true, name, slug, sortOrder };
}
function validateLogProductInput(input) {
  const title = input.title.trim();
  if (!title) return { valid: false, error: "Product title is required." };
  if (title.length > LOG_LIMITS.productTitleMax) {
    return {
      valid: false,
      error: `Product title must be ${LOG_LIMITS.productTitleMax} characters or fewer.`
    };
  }
  const cardLabel = (input.cardLabel.trim() || title).slice(0, LOG_LIMITS.cardLabelMax);
  const subtitle = input.subtitle.trim().slice(0, LOG_LIMITS.subtitleMax);
  const description = input.description.trim().slice(0, LOG_LIMITS.descriptionMax);
  const categoryId = input.categoryId.trim() || "general";
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(categoryId)) {
    return { valid: false, error: "Please select a valid category." };
  }
  const categoryName = (input.categoryName.trim() || "General").slice(
    0,
    LOG_LIMITS.categoryNameMax
  );
  const rawPrice = Number(input.price);
  if (!Number.isFinite(rawPrice) || rawPrice <= 0 || rawPrice > LOG_LIMITS.maxPrice) {
    return {
      valid: false,
      error: `Price must be between $0.01 and ${formatLogPrice(LOG_LIMITS.maxPrice)}.`
    };
  }
  const price = Number(rawPrice.toFixed(2));
  const rawStock = Number(input.stock);
  if (!Number.isFinite(rawStock) || rawStock < 0 || rawStock > LOG_LIMITS.maxStock) {
    return {
      valid: false,
      error: `Stock must be a whole number between 0 and ${LOG_LIMITS.maxStock.toLocaleString()}.`
    };
  }
  const stock = Math.floor(rawStock);
  const accentColor = input.accentColor.trim() || "#2563eb";
  if (!HEX_COLOR_PATTERN.test(accentColor)) {
    return {
      valid: false,
      error: "Accent color must be a valid 6-digit hex color (e.g. #2563eb)."
    };
  }
  const labelColor = input.labelColor.trim() || "#ffffff";
  if (!HEX_COLOR_PATTERN.test(labelColor)) {
    return {
      valid: false,
      error: "Label color must be a valid 6-digit hex color (e.g. #ffffff)."
    };
  }
  const imageUrl = input.imageUrl.trim();
  if (imageUrl.length > LOG_LIMITS.imageUrlMax) {
    return {
      valid: false,
      error: `Image URL must be ${LOG_LIMITS.imageUrlMax} characters or fewer.`
    };
  }
  if (imageUrl && !SAFE_URL_PATTERN.test(imageUrl)) {
    return {
      valid: false,
      error: "Image URL must start with https:// or http://."
    };
  }
  const badgeText = input.badgeText.trim().slice(0, LOG_LIMITS.badgeTextMax);
  const deliveryNote = input.deliveryNote.trim().slice(0, LOG_LIMITS.deliveryNoteMax);
  const rawSort = Number(input.sortOrder ?? 0);
  const sortOrder = Number.isFinite(rawSort) ? Math.max(0, Math.min(LOG_LIMITS.maxSortOrder, Math.round(rawSort))) : 0;
  return {
    valid: true,
    data: {
      title,
      cardLabel,
      subtitle,
      description,
      categoryId,
      categoryName,
      price,
      pricePrefix: input.pricePrefix === "from" ? "from" : "exact",
      stock,
      isHot: Boolean(input.isHot),
      layoutStyle: input.layoutStyle === "tile" ? "tile" : "featured",
      accentColor: accentColor.toLowerCase(),
      labelColor: labelColor.toLowerCase(),
      imageUrl,
      badgeText,
      deliveryNote,
      sortOrder,
      active: Boolean(input.active)
    }
  };
}
function validateLogsStoreConfigInput(input) {
  const heroTitle = input.heroTitle.trim();
  if (!heroTitle || heroTitle.length > LOG_LIMITS.heroTitleMax) {
    return {
      valid: false,
      error: `Header title must be 1-${LOG_LIMITS.heroTitleMax} characters.`
    };
  }
  const telegramUrl = input.telegramUrl.trim();
  if (telegramUrl && !SAFE_URL_PATTERN.test(telegramUrl)) {
    return {
      valid: false,
      error: "Telegram URL must start with https:// or http://."
    };
  }
  return {
    valid: true,
    data: {
      heroTitle,
      heroSubtitle: input.heroSubtitle.trim().slice(0, LOG_LIMITS.heroSubtitleMax),
      watermarkPrefix: input.watermarkPrefix.trim().slice(0, LOG_LIMITS.watermarkMax),
      watermarkSuffix: input.watermarkSuffix.trim().slice(0, LOG_LIMITS.watermarkMax),
      hotSectionTitle: input.hotSectionTitle.trim().slice(0, LOG_LIMITS.sectionTitleMax) || "Hot Products",
      gridSectionTitle: input.gridSectionTitle.trim().slice(0, LOG_LIMITS.sectionTitleMax) || "Browse Catalog",
      telegramUrl: telegramUrl.slice(0, LOG_LIMITS.telegramUrlMax),
      showFloatingSupport: Boolean(input.showFloatingSupport),
      showBackToTop: Boolean(input.showBackToTop)
    }
  };
}
var STARTER_LOG_CATEGORIES = [
  { name: "Featured Bundles", sortOrder: 1 },
  { name: "Retail & Dining", sortOrder: 2 },
  { name: "Email & Cloud", sortOrder: 3 },
  { name: "Gaming & Media", sortOrder: 4 }
];
var STARTER_LOG_PRODUCTS = [
  {
    categorySlug: "featured-bundles",
    title: "VIP Channel Bundle [NEW]",
    cardLabel: "VIP ACCESS",
    subtitle: "Priority updates and curated catalog drops delivered to your account.",
    description: "Includes instant queue placement, priority support ticket routing, and weekly restock alerts managed by rulf.pro admins.",
    price: 25,
    pricePrefix: "exact",
    stock: 25,
    isHot: true,
    layoutStyle: "featured",
    accentColor: "#2563eb",
    labelColor: "#f8fafc",
    imageUrl: "",
    badgeText: "",
    deliveryNote: "An admin will deliver your bundle credentials inside My Orders.",
    sortOrder: 1,
    active: true
  },
  {
    categorySlug: "featured-bundles",
    title: "Starter Fresh Pack [INSTANT]",
    cardLabel: "STARTER",
    subtitle: "Curated entry pack ideal for testing storefront fulfillment.",
    description: "Lightweight starter log package with verified formatting and full order history export support.",
    price: 2.5,
    pricePrefix: "exact",
    stock: 100,
    isHot: true,
    layoutStyle: "featured",
    accentColor: "#3b82f6",
    labelColor: "#60a5fa",
    imageUrl: "",
    badgeText: "",
    deliveryNote: "Fulfillment details appear in your Log Orders table once processed.",
    sortOrder: 2,
    active: true
  },
  {
    categorySlug: "retail-dining",
    title: "Dining Rewards Pack",
    cardLabel: "Dining",
    subtitle: "Structured dining loyalty log pack",
    description: "Editable placeholder tile \u2014 customize title, color, image URL, and stock in Admin Panel.",
    price: 0.5,
    pricePrefix: "from",
    stock: 60,
    isHot: false,
    layoutStyle: "tile",
    accentColor: "#5d7128",
    labelColor: "#ffffff",
    imageUrl: "",
    badgeText: "",
    deliveryNote: "Delivered via My Orders after admin fulfillment.",
    sortOrder: 3,
    active: true
  },
  {
    categorySlug: "retail-dining",
    title: "Department Store Pack",
    cardLabel: "Retail",
    subtitle: "Department retail rewards catalog entry",
    description: "Editable placeholder tile \u2014 customize title, color, image URL, and stock in Admin Panel.",
    price: 4,
    pricePrefix: "from",
    stock: 30,
    isHot: false,
    layoutStyle: "tile",
    accentColor: "#dc1e26",
    labelColor: "#ffffff",
    imageUrl: "",
    badgeText: "",
    deliveryNote: "Delivered via My Orders after admin fulfillment.",
    sortOrder: 4,
    active: true
  },
  {
    categorySlug: "email-cloud",
    title: "Inbox & Mail Logs",
    cardLabel: "Mail",
    subtitle: "Standard mailbox digest bundle",
    description: "Editable placeholder tile \u2014 customize title, color, image URL, and stock in Admin Panel.",
    price: 1.25,
    pricePrefix: "from",
    stock: 80,
    isHot: false,
    layoutStyle: "tile",
    accentColor: "#8ecae6",
    labelColor: "#0f172a",
    imageUrl: "",
    badgeText: "",
    deliveryNote: "Delivered via My Orders after admin fulfillment.",
    sortOrder: 5,
    active: true
  },
  {
    categorySlug: "gaming-media",
    title: "Gaming Store Pack",
    cardLabel: "Gaming",
    subtitle: "Digital gaming pass and archive logs",
    description: "Editable placeholder tile \u2014 customize title, color, image URL, and stock in Admin Panel.",
    price: 1,
    pricePrefix: "from",
    stock: 50,
    isHot: false,
    layoutStyle: "tile",
    accentColor: "#1f7a38",
    labelColor: "#ffffff",
    imageUrl: "",
    badgeText: "",
    deliveryNote: "Delivered via My Orders after admin fulfillment.",
    sortOrder: 6,
    active: true
  }
];

// src/lib/partnerApplications.ts
var PARTNER_APPLICATION_MESSAGE_MAX_LENGTH = 1e3;
var PARTNER_CHAT_MESSAGE_MAX_LENGTH = 2e3;
var PARTNER_CHAT_MAX_IMAGES = 3;
var PARTNER_CHAT_MAX_IMAGE_BYTES = Math.floor(2.5 * 1024 * 1024);
function validateApplicationMessage(rawMessage) {
  const normalized = rawMessage.trim();
  if (normalized.length > PARTNER_APPLICATION_MESSAGE_MAX_LENGTH) {
    return {
      valid: false,
      message: `Message must be at most ${PARTNER_APPLICATION_MESSAGE_MAX_LENGTH} characters.`
    };
  }
  return { valid: true, normalized };
}
function validatePartnerChatMessage(input) {
  const body = input.body.trim();
  if (!body && input.attachmentNames.length === 0) {
    return {
      valid: false,
      message: "Enter a message or attach an image before sending."
    };
  }
  if (body.length > PARTNER_CHAT_MESSAGE_MAX_LENGTH) {
    return {
      valid: false,
      message: `Message must be at most ${PARTNER_CHAT_MESSAGE_MAX_LENGTH} characters.`
    };
  }
  if (input.attachmentNames.length > PARTNER_CHAT_MAX_IMAGES) {
    return {
      valid: false,
      message: `You can attach up to ${PARTNER_CHAT_MAX_IMAGES} images per message.`
    };
  }
  return { valid: true };
}
function sortApplicationsNewestFirst(applications) {
  return [...applications].sort((a, b) => {
    const diff = Date.parse(b.createdAt) - Date.parse(a.createdAt);
    if (Number.isFinite(diff) && diff !== 0) {
      return diff;
    }
    return b.id.localeCompare(a.id);
  });
}
function getRoleEligibility(applications, role) {
  const roleApps = sortApplicationsNewestFirst(
    applications.filter((app2) => app2.role === role)
  );
  if (roleApps.some((app2) => app2.status === "approved")) {
    return {
      allowed: false,
      statusLabel: role === "seller" ? "Approved seller" : "Approved reseller",
      blockedReason: `Your ${role} role is already approved.`
    };
  }
  const latest = roleApps[0];
  if (!latest) {
    return {
      allowed: true,
      statusLabel: role === "seller" ? "Not a seller yet" : "Not a reseller yet"
    };
  }
  if (latest.status === "pending") {
    return {
      allowed: false,
      statusLabel: "Pending review",
      blockedReason: "A pending application blocks a second apply of the same type."
    };
  }
  return {
    allowed: true,
    statusLabel: "Rejected (you can re-apply)"
  };
}

// src/server/auth.ts
import crypto from "node:crypto";

// src/server/db.ts
import pg from "pg";
var { Pool } = pg;
var SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    remember_me BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions (expires_at)`,
  `CREATE TABLE IF NOT EXISTS wallets (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    balance NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
    is_vip BOOLEAN NOT NULL DEFAULT FALSE,
    last_redeem_code TEXT,
    last_log_order_id TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS weekly_leaderboard (
    id TEXT PRIMARY KEY,
    week_start TEXT NOT NULL,
    user_display TEXT NOT NULL,
    weekly_deposits NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (weekly_deposits >= 0),
    is_vip BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_weekly_leaderboard_week ON weekly_leaderboard (week_start, weekly_deposits DESC)`,
  `CREATE TABLE IF NOT EXISTS redeem_codes (
    code TEXT PRIMARY KEY,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    redeemed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    redeemed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS referral_codes (
    code TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_referral_codes_owner ON referral_codes (owner_id)`,
  `CREATE TABLE IF NOT EXISTS referrals (
    referred_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    referrer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    referral_code TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
    deposit_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
    reward_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals (referrer_id)`,
  `CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    issue_type TEXT NOT NULL DEFAULT 'Other',
    related_purchase TEXT NOT NULL DEFAULT 'None',
    order_ref TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
    message_count INTEGER NOT NULL DEFAULT 1,
    proof_names JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMPTZ
  )`,
  `CREATE INDEX IF NOT EXISTS idx_tickets_owner ON tickets (owner_id, updated_at DESC)`,
  `CREATE TABLE IF NOT EXISTS ticket_messages (
    id TEXT PRIMARY KEY,
    ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    owner_id TEXT NOT NULL,
    sender_role TEXT NOT NULL CHECK (sender_role IN ('user', 'admin', 'system')),
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket ON ticket_messages (ticket_id, created_at ASC)`,
  `CREATE TABLE IF NOT EXISTS partner_applications (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('seller', 'reseller')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    message TEXT NOT NULL,
    message_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_partner_apps_owner ON partner_applications (owner_id, updated_at DESC)`,
  `CREATE TABLE IF NOT EXISTS partner_application_messages (
    id TEXT PRIMARY KEY,
    application_id TEXT NOT NULL REFERENCES partner_applications(id) ON DELETE CASCADE,
    owner_id TEXT NOT NULL,
    sender_role TEXT NOT NULL CHECK (sender_role IN ('user', 'admin')),
    body TEXT NOT NULL,
    attachment_names JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_partner_app_msgs_app ON partner_application_messages (application_id, created_at ASC)`,
  `CREATE TABLE IF NOT EXISTS card_bases (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    refundable BOOLEAN NOT NULL DEFAULT TRUE,
    valid_rate INTEGER NOT NULL DEFAULT 80 CHECK (valid_rate >= 0 AND valid_rate <= 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS card_inventory (
    id TEXT PRIMARY KEY,
    last4 TEXT NOT NULL,
    bin TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL DEFAULT '',
    level TEXT NOT NULL DEFAULT '',
    issuer TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '-',
    zip TEXT NOT NULL DEFAULT '',
    base_name TEXT NOT NULL,
    price_per_card NUMERIC(12, 2) NOT NULL CHECK (price_per_card >= 0),
    refundable BOOLEAN NOT NULL DEFAULT TRUE,
    has_email BOOLEAN NOT NULL DEFAULT FALSE,
    has_phone BOOLEAN NOT NULL DEFAULT FALSE,
    has_name BOOLEAN NOT NULL DEFAULT FALSE,
    has_full_address BOOLEAN NOT NULL DEFAULT FALSE,
    has_dob BOOLEAN NOT NULL DEFAULT FALSE,
    has_ssn BOOLEAN NOT NULL DEFAULT FALSE,
    has_ip_address BOOLEAN NOT NULL DEFAULT FALSE,
    has_user_agent BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'sold')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_card_inventory_status ON card_inventory (status, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    base_name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    bins JSONB NOT NULL DEFAULT '[]'::jsonb,
    price_per_card NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Completed' CHECK (status IN ('Pending', 'Completed', 'Refunded')),
    refund_policy TEXT NOT NULL DEFAULT 'Refundable' CHECK (refund_policy IN ('Refundable', 'Non-refundable')),
    cards JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_owner ON orders (owner_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS refund_checks (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_refund_checks_owner ON refund_checks (owner_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS account_deletion_requests (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS deposits (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_display TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    week_start TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'admin_deposit' CHECK (source IN ('admin_deposit', 'crypto_deposit')),
    status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_deposits_owner ON deposits (owner_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_deposits_week ON deposits (week_start)`,
  `CREATE TABLE IF NOT EXISTS deposit_requests (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    method TEXT NOT NULL CHECK (method IN ('crypto', 'cashapp', 'chime', 'paypal')),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'expired', 'rejected')),
    note_code TEXT NOT NULL DEFAULT '',
    destination TEXT NOT NULL DEFAULT '',
    coin_symbol TEXT NOT NULL DEFAULT '',
    network_label TEXT NOT NULL DEFAULT '',
    pay_currency TEXT NOT NULL DEFAULT '',
    pay_amount NUMERIC(20, 8) NOT NULL DEFAULT 0,
    pay_address TEXT NOT NULL DEFAULT '',
    payment_id TEXT NOT NULL DEFAULT '',
    gateway_status TEXT NOT NULL DEFAULT '',
    expires_at TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_deposit_requests_owner ON deposit_requests (owner_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    message TEXT NOT NULL,
    link TEXT NOT NULL DEFAULT '',
    banner_color TEXT NOT NULL DEFAULT '#be123c',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_announcements_active ON announcements (active, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS discount_codes (
    code TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('percent', 'fixed')),
    value NUMERIC(12, 2) NOT NULL CHECK (value > 0),
    min_order NUMERIC(12, 2) NOT NULL DEFAULT 0,
    max_uses INTEGER NOT NULL DEFAULT 1,
    used_count INTEGER NOT NULL DEFAULT 0,
    expires_at TEXT NOT NULL DEFAULT '',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS log_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS log_products (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    card_label TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    category_id TEXT NOT NULL,
    category_name TEXT NOT NULL,
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    price_prefix TEXT NOT NULL DEFAULT 'exact' CHECK (price_prefix IN ('exact', 'from')),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    sold_count INTEGER NOT NULL DEFAULT 0 CHECK (sold_count >= 0),
    is_hot BOOLEAN NOT NULL DEFAULT FALSE,
    layout_style TEXT NOT NULL DEFAULT 'featured' CHECK (layout_style IN ('featured', 'tile')),
    accent_color TEXT NOT NULL DEFAULT '#2563eb',
    label_color TEXT NOT NULL DEFAULT '#ffffff',
    image_url TEXT NOT NULL DEFAULT '',
    badge_text TEXT NOT NULL DEFAULT '',
    delivery_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    last_order_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_log_products_active ON log_products (active, sort_order ASC)`,
  `CREATE TABLE IF NOT EXISTS log_orders (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    owner_username TEXT NOT NULL,
    product_id TEXT NOT NULL,
    product_title TEXT NOT NULL,
    category_name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Completed', 'Refunded')),
    delivery_content TEXT NOT NULL DEFAULT '',
    delivery_note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_log_orders_owner ON log_orders (owner_id, created_at DESC)`
];
var pool = null;
var poolUrl = null;
var schemaReadyPromise = null;
function getDatabaseUrl() {
  return (process.env.DATABASE_URL || "").trim();
}
function isDatabaseConfigured() {
  const url = getDatabaseUrl();
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}
function shouldUseSsl(connectionString) {
  if (process.env.DATABASE_SSL?.toLowerCase() === "false") {
    return false;
  }
  try {
    const parsed = new URL(connectionString);
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "::1") {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}
function getPool() {
  const url = getDatabaseUrl();
  if (!isDatabaseConfigured()) {
    const err = new Error(
      "Supabase database is not configured yet. Add DATABASE_URL to your environment variables."
    );
    err.code = "DB_NOT_CONFIGURED";
    err.status = 503;
    throw err;
  }
  if (!pool || poolUrl !== url) {
    if (pool) {
      void pool.end().catch(() => void 0);
    }
    poolUrl = url;
    schemaReadyPromise = null;
    try {
      pool = new Pool({
        connectionString: url,
        ssl: shouldUseSsl(url) ? { rejectUnauthorized: false } : void 0,
        max: Number(process.env.DATABASE_POOL_MAX) || 10,
        idleTimeoutMillis: 3e4,
        connectionTimeoutMillis: 1e4
      });
    } catch (err) {
      pool = null;
      poolUrl = null;
      console.error("Invalid DATABASE_URL configuration:", err);
      const cfgErr = new Error(
        "DATABASE_URL format is invalid. Check your Supabase connection string (URL-encode special characters in the password)."
      );
      cfgErr.code = "DB_CONFIG_INVALID";
      cfgErr.status = 503;
      throw cfgErr;
    }
    pool.on("error", (err) => {
      console.error("Unexpected PostgreSQL pool error:", err.message);
    });
  }
  return pool;
}
async function ensureSchema() {
  if (schemaReadyPromise) {
    return schemaReadyPromise;
  }
  schemaReadyPromise = (async () => {
    const activePool = getPool();
    const client = await activePool.connect();
    try {
      try {
        await client.query(`SELECT 1 FROM users LIMIT 1`);
        await client.query(`SELECT 1 FROM log_orders LIMIT 1`);
        return;
      } catch {
      }
      for (const stmt of SCHEMA_STATEMENTS) {
        await client.query(stmt);
      }
    } finally {
      client.release();
    }
  })().catch((err) => {
    schemaReadyPromise = null;
    console.error("Database schema initialization failed:", err);
    throw new Error("Unable to initialize database schema.", { cause: err });
  });
  return schemaReadyPromise;
}
async function query(text, params = []) {
  await ensureSchema();
  try {
    return await getPool().query(text, params);
  } catch (err) {
    console.error("Database query failed:", err);
    throw new Error("Database operation failed.", { cause: err });
  }
}
async function withTransaction(fn) {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => void 0);
    throw err;
  } finally {
    client.release();
  }
}
function requireDbConfigured(_req, res, next) {
  if (!isDatabaseConfigured()) {
    res.status(503).json({
      code: "DB_NOT_CONFIGURED",
      error: "Supabase database is not configured yet. Set DATABASE_URL in your environment variables."
    });
    return;
  }
  next();
}

// src/server/auth.ts
var BOOTSTRAP_ADMIN_EMAILS = /* @__PURE__ */ new Set([
  "itsmvsic@gmail.com",
  "vexitaltvbusiness@gmail.com",
  "itsmvsic@users.rulf.fo",
  "ashhtentv@gmail.com",
  "ashhtentv@users.rulf.fo"
]);
var BOOTSTRAP_ADMIN_USERNAMES = /* @__PURE__ */ new Set(["itsmvsic", "ashhtentv"]);
function isBootstrapAdmin(username, email) {
  if (BOOTSTRAP_ADMIN_USERNAMES.has(username.trim().toLowerCase())) {
    return true;
  }
  if (email && BOOTSTRAP_ADMIN_EMAILS.has(email.trim().toLowerCase())) {
    return true;
  }
  return false;
}
function generateId(prefix = "") {
  const rand = crypto.randomBytes(12).toString("hex");
  return prefix ? `${prefix}_${rand}` : rand;
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) {
    return false;
  }
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(hashHex, "hex");
    if (derived.length !== storedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}
var EPHEMERAL_SESSION_KEY = crypto.randomBytes(32).toString("hex");
function getSessionSecret() {
  const envSecret = (process.env.SESSION_SECRET || "").trim();
  return envSecret || EPHEMERAL_SESSION_KEY;
}
function hashSessionToken(rawToken) {
  return crypto.createHmac("sha256", getSessionSecret()).update(rawToken).digest("hex");
}
async function createSessionForUser(userId, rememberMe) {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1e3 : 24 * 60 * 60 * 1e3;
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();
  await query(
    `INSERT INTO sessions (token_hash, user_id, remember_me, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [tokenHash, userId, Boolean(rememberMe), expiresAt]
  );
  void query(`DELETE FROM sessions WHERE expires_at <= NOW()`).catch(() => void 0);
  return { token: rawToken, expiresAt };
}
async function revokeSessionByHash(tokenHash) {
  await query(`DELETE FROM sessions WHERE token_hash = $1`, [tokenHash]);
}
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return null;
  }
  const token = header.slice("Bearer ".length).trim();
  return token.length >= 16 && token.length <= 256 ? token : null;
}
async function authenticateRequest(req) {
  if (!isDatabaseConfigured()) {
    return null;
  }
  const rawToken = extractBearerToken(req);
  if (!rawToken) {
    return null;
  }
  const tokenHash = hashSessionToken(rawToken);
  const result = await query(
    `SELECT u.id, u.username, u.email, u.is_admin, u.two_factor_enabled, u.created_at,
            s.remember_me, s.expires_at
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    tokenHash,
    user: {
      id: row.id,
      username: row.username,
      email: row.email,
      isAdmin: Boolean(row.is_admin) || isBootstrapAdmin(row.username, row.email),
      twoFactorEnabled: Boolean(row.two_factor_enabled),
      createdAt: new Date(row.created_at).toISOString(),
      session: {
        rememberMe: Boolean(row.remember_me),
        expiresAt: new Date(row.expires_at).toISOString()
      }
    }
  };
}
async function requireAuth(req, res, next) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      res.status(401).json({ error: "Authentication required. Please sign in." });
      return;
    }
    req.authUser = auth.user;
    req.authTokenHash = auth.tokenHash;
    next();
  } catch (err) {
    console.error("Auth verification error:", err);
    res.status(503).json({ error: "Unable to verify session right now." });
  }
}
async function requireAdmin(req, res, next) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (!auth.user.isAdmin) {
      res.status(403).json({ error: "Admin access required." });
      return;
    }
    req.authUser = auth.user;
    req.authTokenHash = auth.tokenHash;
    next();
  } catch (err) {
    console.error("Admin verification error:", err);
    res.status(503).json({ error: "Unable to verify admin privileges right now." });
  }
}
var rateBuckets = /* @__PURE__ */ new Map();
function rateLimitAuth(maxRequests, windowMs) {
  return (req, res, next) => {
    const now = Date.now();
    if (rateBuckets.size > 2e3) {
      for (const [k, v] of rateBuckets.entries()) {
        if (v.resetAt <= now) rateBuckets.delete(k);
      }
    }
    const key = `${req.ip || "unknown"}:${req.path}`;
    const existing = rateBuckets.get(key);
    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      res.status(429).json({
        error: "Too many requests. Please wait a minute and try again."
      });
      return;
    }
    existing.count += 1;
    next();
  };
}

// src/server/storeRoutes.ts
import express from "express";

// src/lib/redeemCode.ts
var REDEEM_CODE_PATTERN = /^[A-Z0-9-]{4,32}$/;
function normalizeRedeemCode(raw) {
  return raw.trim().toUpperCase();
}
function validateRedeemCode(raw) {
  const normalized = normalizeRedeemCode(raw);
  if (!normalized) {
    return {
      valid: false,
      normalized,
      message: "Enter a redeem code."
    };
  }
  if (!REDEEM_CODE_PATTERN.test(normalized)) {
    return {
      valid: false,
      normalized,
      message: "Codes must be 4\u201332 letters, numbers, or hyphens."
    };
  }
  return {
    valid: true,
    normalized
  };
}

// src/lib/referral.ts
var REFERRAL_CODE_PATTERN = /^[A-Z0-9]{6,16}$/;
function normalizeReferralCode(raw) {
  return raw.trim().toUpperCase();
}
function isValidReferralCodeFormat(raw) {
  return REFERRAL_CODE_PATTERN.test(normalizeReferralCode(raw));
}
function deriveReferralCode(uid) {
  const input = uid.trim() || "rulf";
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, "0");
  return hex.slice(0, 8);
}
function summarizeReferrals(records) {
  let paidReferrals = 0;
  let pendingReferrals = 0;
  let totalRewards = 0;
  let totalDeposits = 0;
  for (const record of records) {
    if (record.status === "paid") {
      paidReferrals += 1;
    } else {
      pendingReferrals += 1;
    }
    if (Number.isFinite(record.rewardTotal) && record.rewardTotal > 0) {
      totalRewards += record.rewardTotal;
    }
    if (Number.isFinite(record.depositTotal) && record.depositTotal > 0) {
      totalDeposits += record.depositTotal;
    }
  }
  return {
    totalReferrals: records.length,
    paidReferrals,
    pendingReferrals,
    totalRewards,
    totalDeposits
  };
}

// src/lib/tickets.ts
var TICKET_SUBJECT_MAX_LENGTH = 200;
var TICKET_MESSAGE_MAX_LENGTH = 2e3;
var TICKET_MAX_IMAGE_BYTES = Math.floor(2.5 * 1024 * 1024);
var TICKET_RATE_LIMIT_PER_24H = 5;
function validateTicketSubmission(input) {
  const subject = input.subject.trim();
  const message = input.message.trim();
  if (!subject) {
    return { valid: false, message: "Subject is required." };
  }
  if (subject.length > TICKET_SUBJECT_MAX_LENGTH) {
    return {
      valid: false,
      message: `Subject must be at most ${TICKET_SUBJECT_MAX_LENGTH} characters.`
    };
  }
  if (!message) {
    return { valid: false, message: "Message is required." };
  }
  if (message.length > TICKET_MESSAGE_MAX_LENGTH) {
    return {
      valid: false,
      message: `Message must be at most ${TICKET_MESSAGE_MAX_LENGTH} characters.`
    };
  }
  return { valid: true };
}

// src/server/storeRoutes.ts
var storeRouter = express.Router();
var toIso = (value) => {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value.trim()) return value;
  return (/* @__PURE__ */ new Date()).toISOString();
};
var toNum = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
var HttpError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
function sendErr(res, err, fallback) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err?.code === "DB_NOT_CONFIGURED") {
    res.status(503).json({
      code: "DB_NOT_CONFIGURED",
      error: "Supabase database is not configured yet. Set DATABASE_URL in your environment variables."
    });
    return;
  }
  console.error(fallback, err);
  res.status(500).json({ error: fallback });
}
function mergeSiteSettings(value, updatedAt) {
  const obj = value && typeof value === "object" ? value : {};
  const rawPm = obj.paymentMethods && typeof obj.paymentMethods === "object" ? obj.paymentMethods : {};
  const rawFv = obj.featureVisibility && typeof obj.featureVisibility === "object" ? obj.featureVisibility : {};
  const paymentMethods = Object.keys(DEFAULT_SITE_SETTINGS.paymentMethods).reduce(
    (acc, key) => {
      const fallback = DEFAULT_SITE_SETTINGS.paymentMethods[key];
      const item = rawPm[key] && typeof rawPm[key] === "object" ? rawPm[key] : {};
      acc[key] = {
        enabled: typeof item.enabled === "boolean" ? item.enabled : fallback.enabled,
        handle: typeof item.handle === "string" ? item.handle.slice(0, 120) : "",
        minDeposit: typeof item.minDeposit === "number" && Number.isFinite(item.minDeposit) ? Math.max(0, item.minDeposit) : fallback.minDeposit,
        feePercent: typeof item.feePercent === "number" && Number.isFinite(item.feePercent) ? Math.max(0, Math.min(100, item.feePercent)) : fallback.feePercent
      };
      return acc;
    },
    {}
  );
  const fvKeys = Object.keys(
    DEFAULT_SITE_SETTINGS.featureVisibility
  );
  const featureVisibility = fvKeys.reduce((acc, key) => {
    acc[key] = typeof rawFv[key] === "boolean" ? rawFv[key] : DEFAULT_SITE_SETTINGS.featureVisibility[key];
    return acc;
  }, {});
  return {
    paymentMethods,
    featureVisibility,
    updatedAt: toIso(updatedAt)
  };
}
storeRouter.get("/settings/public", requireDbConfigured, async (_req, res) => {
  try {
    const result = await query(
      `SELECT value, updated_at FROM site_settings WHERE key = 'config' LIMIT 1`
    );
    const row = result.rows[0];
    if (!row) {
      res.json(DEFAULT_SITE_SETTINGS);
      return;
    }
    res.json(mergeSiteSettings(row.value, row.updated_at));
  } catch (err) {
    sendErr(res, err, "Unable to load payment settings.");
  }
});
storeRouter.get("/announcements/active", requireDbConfigured, async (_req, res) => {
  try {
    const result = await query(
      `SELECT id, message, link, banner_color, active, created_at, updated_at
       FROM announcements
       WHERE active = TRUE
       ORDER BY created_at DESC
       LIMIT 25`
    );
    res.json(
      result.rows.map((r) => ({
        id: r.id,
        message: String(r.message ?? ""),
        link: String(r.link ?? ""),
        bannerColor: /^#[0-9a-fA-F]{6}$/.test(String(r.banner_color ?? "")) ? String(r.banner_color) : "#be123c",
        active: Boolean(r.active),
        createdAt: toIso(r.created_at),
        updatedAt: toIso(r.updated_at)
      }))
    );
  } catch (err) {
    sendErr(res, err, "Unable to load announcements.");
  }
});
storeRouter.get("/wallet", requireDbConfigured, requireAuth, async (req, res) => {
  try {
    const uid = req.authUser.id;
    const result = await query(
      `SELECT balance, is_vip FROM wallets WHERE user_id = $1 LIMIT 1`,
      [uid]
    );
    if (!result.rows[0]) {
      await query(
        `INSERT INTO wallets (user_id, balance, is_vip) VALUES ($1, 0, FALSE)
         ON CONFLICT (user_id) DO NOTHING`,
        [uid]
      );
      res.json({ balance: 0, isVip: false });
      return;
    }
    res.json({
      balance: toNum(result.rows[0].balance, 0),
      isVip: Boolean(result.rows[0].is_vip)
    });
  } catch (err) {
    sendErr(res, err, "Unable to load wallet balance.");
  }
});
storeRouter.get("/leaderboard", requireDbConfigured, requireAuth, async (req, res) => {
  const weekStart = typeof req.query.weekStart === "string" ? req.query.weekStart.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
    res.json([]);
    return;
  }
  try {
    const result = await query(
      `SELECT user_display, weekly_deposits, is_vip
       FROM weekly_leaderboard
       WHERE week_start = $1
       ORDER BY weekly_deposits DESC
       LIMIT 50`,
      [weekStart]
    );
    res.json(
      result.rows.map((r) => ({
        userDisplay: String(r.user_display || "***"),
        weeklyDeposits: toNum(r.weekly_deposits, 0),
        isVip: Boolean(r.is_vip)
      }))
    );
  } catch (err) {
    sendErr(res, err, "Unable to load leaderboard.");
  }
});
storeRouter.post(
  "/redeem-codes/claim",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const rawCode = typeof req.body?.code === "string" ? req.body.code : "";
    const check = validateRedeemCode(rawCode);
    if (!check.valid) {
      res.status(400).json({ error: check.message });
      return;
    }
    try {
      const uid = req.authUser.id;
      const outcome = await withTransaction(async (client) => {
        const codeRes = await client.query(
          `SELECT code, amount, redeemed_by FROM redeem_codes WHERE code = $1 FOR UPDATE`,
          [check.normalized]
        );
        const codeRow = codeRes.rows[0];
        if (!codeRow) {
          throw new HttpError(404, "Invalid or expired redeem code.");
        }
        if (codeRow.redeemed_by) {
          throw new HttpError(409, "This code has already been redeemed.");
        }
        const credit = toNum(codeRow.amount, 0);
        if (credit <= 0) {
          throw new HttpError(400, "Invalid or expired redeem code.");
        }
        await client.query(
          `UPDATE redeem_codes SET redeemed_by = $1, redeemed_at = NOW() WHERE code = $2`,
          [uid, check.normalized]
        );
        const walletRes = await client.query(
          `INSERT INTO wallets (user_id, balance, is_vip, last_redeem_code, updated_at)
           VALUES ($1, $2, FALSE, $3, NOW())
           ON CONFLICT (user_id) DO UPDATE
             SET balance = ROUND((wallets.balance + $2)::numeric, 2),
                 last_redeem_code = $3,
                 updated_at = NOW()
           RETURNING balance`,
          [uid, credit, check.normalized]
        );
        return {
          code: check.normalized,
          amount: credit,
          nextBalance: toNum(walletRes.rows[0]?.balance, credit)
        };
      });
      res.json(outcome);
    } catch (err) {
      sendErr(res, err, "Unable to redeem code right now.");
    }
  }
);
storeRouter.get("/referrals", requireDbConfigured, requireAuth, async (req, res) => {
  try {
    const uid = req.authUser.id;
    let codeRes = await query(
      `SELECT code FROM referral_codes WHERE owner_id = $1 LIMIT 1`,
      [uid]
    );
    let referralCode = codeRes.rows[0]?.code ?? "";
    if (!referralCode) {
      const baseCode = deriveReferralCode(uid);
      const candidates = [
        baseCode,
        `${baseCode}${uid.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 4)}`.slice(0, 16)
      ];
      for (const candidate of candidates) {
        if (!isValidReferralCodeFormat(candidate)) continue;
        const ins = await query(
          `INSERT INTO referral_codes (code, owner_id)
           VALUES ($1, $2)
           ON CONFLICT (code) DO NOTHING
           RETURNING code`,
          [candidate, uid]
        );
        if (ins.rows[0]) {
          referralCode = ins.rows[0].code;
          break;
        }
      }
      if (!referralCode) {
        codeRes = await query(
          `SELECT code FROM referral_codes WHERE owner_id = $1 LIMIT 1`,
          [uid]
        );
        referralCode = codeRes.rows[0]?.code || baseCode;
      }
    }
    const refsRes = await query(
      `SELECT referred_id, referrer_id, referral_code, status, deposit_total, reward_total, created_at
       FROM referrals
       WHERE referrer_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [uid]
    );
    const records = refsRes.rows.map((r) => ({
      id: String(r.referred_id),
      referrerId: String(r.referrer_id),
      referredId: String(r.referred_id),
      referralCode: String(r.referral_code || referralCode),
      status: r.status === "paid" ? "paid" : "pending",
      depositTotal: toNum(r.deposit_total, 0),
      rewardTotal: toNum(r.reward_total, 0),
      createdAt: toIso(r.created_at)
    }));
    res.json({
      referralCode,
      records,
      summary: summarizeReferrals(records)
    });
  } catch (err) {
    sendErr(res, err, "Unable to load referral data.");
  }
});
function mapTicketRow(r) {
  return {
    id: String(r.id),
    ownerId: String(r.owner_id),
    subject: String(r.subject ?? ""),
    issueType: String(r.issue_type || "Other"),
    relatedPurchase: String(r.related_purchase || "None"),
    orderRef: String(r.order_ref ?? ""),
    status: r.status === "closed" ? "closed" : "open",
    messageCount: toNum(r.message_count, 1),
    proofNames: Array.isArray(r.proof_names) ? r.proof_names.filter((x) => typeof x === "string") : [],
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
    closedAt: r.closed_at ? toIso(r.closed_at) : null
  };
}
storeRouter.get("/tickets", requireDbConfigured, requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT * FROM tickets WHERE owner_id = $1 ORDER BY updated_at DESC LIMIT 50`,
      [req.authUser.id]
    );
    res.json(result.rows.map((r) => mapTicketRow(r)));
  } catch (err) {
    sendErr(res, err, "Unable to load support tickets.");
  }
});
storeRouter.post("/tickets", requireDbConfigured, requireAuth, async (req, res) => {
  const subject = typeof req.body?.subject === "string" ? req.body.subject : "";
  const message = typeof req.body?.message === "string" ? req.body.message : "";
  const issueType = typeof req.body?.issueType === "string" ? req.body.issueType.slice(0, 60) : "Other";
  const relatedPurchase = typeof req.body?.relatedPurchase === "string" ? req.body.relatedPurchase.slice(0, 40) : "None";
  const orderRef = relatedPurchase === "None" || typeof req.body?.orderRef !== "string" ? "" : req.body.orderRef.trim().slice(0, 160);
  const proofNames = Array.isArray(req.body?.proofNames) ? req.body.proofNames.slice(0, 3).filter((x) => typeof x === "string").map((x) => x.trim().slice(0, 120)).filter(Boolean) : [];
  const check = validateTicketSubmission({ subject, message });
  if (!check.valid) {
    res.status(400).json({ error: check.message });
    return;
  }
  try {
    const uid = req.authUser.id;
    const recentRes = await query(
      `SELECT COUNT(*)::text AS cnt FROM tickets
       WHERE owner_id = $1 AND created_at > NOW() - INTERVAL '24 hours'`,
      [uid]
    );
    if (toNum(recentRes.rows[0]?.cnt, 0) >= TICKET_RATE_LIMIT_PER_24H) {
      res.status(429).json({ error: "You have reached the limit of 5 support tickets in 24 hours." });
      return;
    }
    const ticketId = generateId("tkt");
    const ticket = await withTransaction(async (client) => {
      const ins = await client.query(
        `INSERT INTO tickets (id, owner_id, subject, issue_type, related_purchase, order_ref, status, message_count, proof_names)
         VALUES ($1, $2, $3, $4, $5, $6, 'open', 2, $7::jsonb)
         RETURNING *`,
        [ticketId, uid, subject.trim(), issueType, relatedPurchase, orderRef, JSON.stringify(proofNames)]
      );
      await client.query(
        `INSERT INTO ticket_messages (id, ticket_id, owner_id, sender_role, body)
         VALUES ($1, $2, $3, 'user', $4)`,
        [generateId("msg"), ticketId, uid, message.trim()]
      );
      await client.query(
        `INSERT INTO ticket_messages (id, ticket_id, owner_id, sender_role, body)
         VALUES ($1, $2, $3, 'system', $4)`,
        [
          generateId("msg"),
          ticketId,
          uid,
          "This is an automated reply. You will receive an actual reply within 12 hours or so."
        ]
      );
      return ins.rows[0];
    });
    res.status(201).json(mapTicketRow(ticket));
  } catch (err) {
    sendErr(res, err, "Unable to create support ticket.");
  }
});
storeRouter.get(
  "/tickets/:id/messages",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const ticketId = String(req.params.id || "");
    try {
      const ownerRes = await query(
        `SELECT owner_id FROM tickets WHERE id = $1 LIMIT 1`,
        [ticketId]
      );
      const tRow = ownerRes.rows[0];
      if (!tRow) {
        res.status(404).json({ error: "Ticket not found." });
        return;
      }
      if (tRow.owner_id !== req.authUser.id && !req.authUser.isAdmin) {
        res.status(403).json({ error: "Access denied." });
        return;
      }
      const msgRes = await query(
        `SELECT id, owner_id, sender_role, body, created_at
         FROM ticket_messages
         WHERE ticket_id = $1
         ORDER BY created_at ASC, id ASC
         LIMIT 100`,
        [ticketId]
      );
      res.json(
        msgRes.rows.map((m) => ({
          id: String(m.id),
          ownerId: String(m.owner_id),
          senderRole: m.sender_role === "admin" || m.sender_role === "system" ? m.sender_role : "user",
          body: String(m.body ?? ""),
          createdAt: toIso(m.created_at)
        }))
      );
    } catch (err) {
      sendErr(res, err, "Unable to load ticket messages.");
    }
  }
);
storeRouter.post(
  "/tickets/:id/messages",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const ticketId = String(req.params.id || "");
    const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
    if (!body) {
      res.status(400).json({ error: "Enter a message before sending." });
      return;
    }
    if (body.length > 2e3) {
      res.status(400).json({ error: "Message must be at most 2000 characters." });
      return;
    }
    try {
      const uid = req.authUser.id;
      const updated = await withTransaction(async (client) => {
        const tRes = await client.query(
          `SELECT * FROM tickets WHERE id = $1 FOR UPDATE`,
          [ticketId]
        );
        const tRow = tRes.rows[0];
        if (!tRow) throw new HttpError(404, "Ticket not found.");
        if (tRow.owner_id !== uid && !req.authUser.isAdmin) {
          throw new HttpError(403, "Access denied.");
        }
        if (tRow.status !== "open") {
          throw new HttpError(400, "This ticket is closed.");
        }
        await client.query(
          `INSERT INTO ticket_messages (id, ticket_id, owner_id, sender_role, body)
           VALUES ($1, $2, $3, 'user', $4)`,
          [generateId("msg"), ticketId, uid, body]
        );
        const uRes = await client.query(
          `UPDATE tickets SET message_count = message_count + 1, updated_at = NOW()
           WHERE id = $1 RETURNING *`,
          [ticketId]
        );
        return uRes.rows[0];
      });
      res.json(mapTicketRow(updated));
    } catch (err) {
      sendErr(res, err, "Unable to send ticket reply.");
    }
  }
);
storeRouter.post(
  "/tickets/:id/close",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const ticketId = String(req.params.id || "");
    try {
      const tRes = await query(
        `SELECT owner_id FROM tickets WHERE id = $1 LIMIT 1`,
        [ticketId]
      );
      if (!tRes.rows[0]) {
        res.status(404).json({ error: "Ticket not found." });
        return;
      }
      if (tRes.rows[0].owner_id !== req.authUser.id && !req.authUser.isAdmin) {
        res.status(403).json({ error: "Access denied." });
        return;
      }
      const updated = await query(
        `UPDATE tickets SET status = 'closed', closed_at = NOW(), updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [ticketId]
      );
      res.json(mapTicketRow(updated.rows[0]));
    } catch (err) {
      sendErr(res, err, "Unable to close ticket.");
    }
  }
);
function mapPartnerAppRow(r) {
  const status = r.status === "approved" || r.status === "rejected" ? r.status : "pending";
  return {
    id: String(r.id),
    ownerId: String(r.owner_id),
    role: r.role === "reseller" ? "reseller" : "seller",
    status,
    message: String(r.message ?? ""),
    messageCount: toNum(r.message_count, 0),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at)
  };
}
storeRouter.get(
  "/partner-applications",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    try {
      const result = await query(
        `SELECT * FROM partner_applications WHERE owner_id = $1 ORDER BY updated_at DESC LIMIT 50`,
        [req.authUser.id]
      );
      res.json(result.rows.map((r) => mapPartnerAppRow(r)));
    } catch (err) {
      sendErr(res, err, "Unable to load partner applications.");
    }
  }
);
storeRouter.post(
  "/partner-applications",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const role = req.body?.role === "reseller" ? "reseller" : "seller";
    const message = typeof req.body?.message === "string" ? req.body.message : "";
    const msgCheck = validateApplicationMessage(message);
    if (!msgCheck.valid) {
      res.status(400).json({ error: msgCheck.message });
      return;
    }
    try {
      const uid = req.authUser.id;
      const existingRes = await query(
        `SELECT * FROM partner_applications WHERE owner_id = $1 ORDER BY updated_at DESC LIMIT 50`,
        [uid]
      );
      const existing = existingRes.rows.map((r) => mapPartnerAppRow(r));
      const eligibility = getRoleEligibility(existing, role);
      if (!eligibility.allowed) {
        res.status(409).json({
          error: eligibility.blockedReason ?? `You already have an active ${role} application.`
        });
        return;
      }
      const ins = await query(
        `INSERT INTO partner_applications (id, owner_id, role, status, message, message_count)
         VALUES ($1, $2, $3, 'pending', $4, 0)
         RETURNING *`,
        [generateId("app"), uid, role, msgCheck.normalized]
      );
      res.status(201).json(mapPartnerAppRow(ins.rows[0]));
    } catch (err) {
      sendErr(res, err, "Unable to submit partner application.");
    }
  }
);
storeRouter.get(
  "/partner-applications/:id/messages",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const appId = String(req.params.id || "");
    try {
      const appRes = await query(
        `SELECT owner_id FROM partner_applications WHERE id = $1 LIMIT 1`,
        [appId]
      );
      const appRow = appRes.rows[0];
      if (!appRow) {
        res.status(404).json({ error: "Application not found." });
        return;
      }
      if (appRow.owner_id !== req.authUser.id && !req.authUser.isAdmin) {
        res.status(403).json({ error: "Access denied." });
        return;
      }
      const msgRes = await query(
        `SELECT id, owner_id, sender_role, body, attachment_names, created_at
         FROM partner_application_messages
         WHERE application_id = $1
         ORDER BY created_at ASC, id ASC
         LIMIT 100`,
        [appId]
      );
      res.json(
        msgRes.rows.map((m) => ({
          id: String(m.id),
          ownerId: String(m.owner_id),
          senderRole: m.sender_role === "admin" ? "admin" : "user",
          body: String(m.body ?? ""),
          attachmentNames: Array.isArray(m.attachment_names) ? m.attachment_names.filter((x) => typeof x === "string") : [],
          createdAt: toIso(m.created_at)
        }))
      );
    } catch (err) {
      sendErr(res, err, "Unable to load application messages.");
    }
  }
);
storeRouter.post(
  "/partner-applications/:id/messages",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const appId = String(req.params.id || "");
    const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
    const attachmentNames = Array.isArray(req.body?.attachmentNames) ? req.body.attachmentNames.slice(0, 3).filter((x) => typeof x === "string").map((x) => x.trim().slice(0, 120)).filter(Boolean) : [];
    const check = validatePartnerChatMessage({ body, attachmentNames });
    if (!check.valid) {
      res.status(400).json({ error: check.message });
      return;
    }
    try {
      const uid = req.authUser.id;
      const updated = await withTransaction(async (client) => {
        const appRes = await client.query(
          `SELECT * FROM partner_applications WHERE id = $1 FOR UPDATE`,
          [appId]
        );
        const appRow = appRes.rows[0];
        if (!appRow) throw new HttpError(404, "Application not found.");
        if (appRow.owner_id !== uid && !req.authUser.isAdmin) {
          throw new HttpError(403, "Access denied.");
        }
        if (appRow.status !== "pending") {
          throw new HttpError(400, "Chat closes after approve or reject.");
        }
        await client.query(
          `INSERT INTO partner_application_messages (id, application_id, owner_id, sender_role, body, attachment_names)
           VALUES ($1, $2, $3, 'user', $4, $5::jsonb)`,
          [generateId("pmsg"), appId, uid, body, JSON.stringify(attachmentNames)]
        );
        const uRes = await client.query(
          `UPDATE partner_applications SET message_count = message_count + 1, updated_at = NOW()
           WHERE id = $1 RETURNING *`,
          [appId]
        );
        return uRes.rows[0];
      });
      res.json(mapPartnerAppRow(updated));
    } catch (err) {
      sendErr(res, err, "Unable to send message.");
    }
  }
);
function mapCardRow(r) {
  return {
    id: String(r.id),
    last4: String(r.last4 ?? ""),
    bin: String(r.bin ?? ""),
    brand: String(r.brand ?? ""),
    type: String(r.type ?? ""),
    level: String(r.level ?? ""),
    issuer: String(r.issuer ?? ""),
    country: String(r.country ?? ""),
    city: String(r.city ?? ""),
    state: String(r.state || "-"),
    zip: String(r.zip ?? ""),
    baseName: String(r.base_name ?? ""),
    pricePerCard: toNum(r.price_per_card, 0),
    refundable: Boolean(r.refundable),
    hasEmail: Boolean(r.has_email),
    hasPhone: Boolean(r.has_phone),
    hasName: Boolean(r.has_name),
    hasFullAddress: Boolean(r.has_full_address),
    hasDob: Boolean(r.has_dob),
    hasSsn: Boolean(r.has_ssn),
    hasIpAddress: Boolean(r.has_ip_address),
    hasUserAgent: Boolean(r.has_user_agent),
    status: r.status === "sold" ? "sold" : "available",
    createdAt: toIso(r.created_at)
  };
}
function mapOrderRow(r) {
  const status = r.status === "Pending" || r.status === "Refunded" ? r.status : "Completed";
  const refundPolicy = r.refund_policy === "Non-refundable" ? "Non-refundable" : "Refundable";
  return {
    id: String(r.id),
    ownerId: String(r.owner_id),
    baseName: String(r.base_name ?? ""),
    quantity: toNum(r.quantity, 0),
    bins: Array.isArray(r.bins) ? r.bins.filter((x) => typeof x === "string") : [],
    pricePerCard: toNum(r.price_per_card, 0),
    totalAmount: toNum(r.total_amount, 0),
    status,
    refundPolicy,
    cards: Array.isArray(r.cards) ? r.cards : [],
    createdAt: toIso(r.created_at)
  };
}
storeRouter.get("/card-bases", requireDbConfigured, requireAuth, async (_req, res) => {
  try {
    const result = await query(
      `SELECT id, name, refundable, valid_rate, created_at FROM card_bases ORDER BY name ASC LIMIT 150`
    );
    res.json(
      result.rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        refundable: Boolean(r.refundable),
        validRate: toNum(r.valid_rate, 80),
        createdAt: toIso(r.created_at)
      }))
    );
  } catch (err) {
    sendErr(res, err, "Unable to load card bases.");
  }
});
storeRouter.get("/card-listings", requireDbConfigured, requireAuth, async (_req, res) => {
  try {
    const result = await query(
      `SELECT * FROM card_inventory WHERE status = 'available' ORDER BY created_at DESC LIMIT 500`
    );
    res.json(result.rows.map((r) => mapCardRow(r)));
  } catch (err) {
    sendErr(res, err, "Unable to load card listings.");
  }
});
storeRouter.post(
  "/cards/purchase",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const selectedCardIds = Array.isArray(req.body?.selectedCardIds) ? Array.from(
      new Set(
        req.body.selectedCardIds.filter(
          (x) => typeof x === "string" && x.trim().length > 0
        )
      )
    ) : [];
    if (selectedCardIds.length === 0) {
      res.status(400).json({ error: "No cards selected for purchase." });
      return;
    }
    try {
      const uid = req.authUser.id;
      const result = await withTransaction(async (client) => {
        const walletRes = await client.query(
          `SELECT balance FROM wallets WHERE user_id = $1 FOR UPDATE`,
          [uid]
        );
        const balance = toNum(walletRes.rows[0]?.balance, 0);
        const cardsRes = await client.query(
          `SELECT * FROM card_inventory WHERE id = ANY($1::text[]) FOR UPDATE`,
          [selectedCardIds]
        );
        if (cardsRes.rows.length !== selectedCardIds.length) {
          throw new HttpError(404, "One or more selected cards no longer exist.");
        }
        let total = 0;
        let primaryBase = "";
        let primaryPrice = 0;
        const bins = /* @__PURE__ */ new Set();
        const purchasedCards = [];
        for (const r of cardsRes.rows) {
          if (r.status !== "available") {
            throw new HttpError(409, "One or more selected cards have already been sold.");
          }
          const price = toNum(r.price_per_card, 1);
          total += price;
          if (!primaryBase) {
            primaryBase = String(r.base_name || "");
            primaryPrice = price;
          }
          if (r.bin) bins.add(String(r.bin));
          purchasedCards.push({
            cardNumber: r.last4 ? `\u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 ${r.last4}` : "\u2022\u2022\u2022\u2022",
            cvv: "123",
            expiry: "12/28",
            name: r.has_name ? "Valued Customer" : "",
            email: r.has_email ? "customer@example.com" : "",
            phone: r.has_phone ? "316-555-0192" : "",
            address: r.has_full_address ? "123 Main St" : "",
            city: String(r.city || ""),
            state: String(r.state || ""),
            zip: String(r.zip || ""),
            bin: String(r.bin || ""),
            brand: String(r.brand || "VISA"),
            type: String(r.type || "CREDIT"),
            level: String(r.level || "TRADITIONAL"),
            issuer: String(r.issuer || "UNKNOWN BANK"),
            country: String(r.country || "USA"),
            ipAddress: r.has_ip_address ? "192.168.1.1" : ""
          });
        }
        total = Number(total.toFixed(2));
        if (balance + 1e-4 < total) {
          throw new HttpError(
            400,
            `Insufficient balance ($${balance.toFixed(2)}) for total ($${total.toFixed(2)}).`
          );
        }
        const nextBalance = Math.max(0, Number((balance - total).toFixed(2)));
        await client.query(
          `INSERT INTO wallets (user_id, balance, is_vip, updated_at)
           VALUES ($1, $2, FALSE, NOW())
           ON CONFLICT (user_id) DO UPDATE SET balance = $2, updated_at = NOW()`,
          [uid, nextBalance]
        );
        await client.query(
          `UPDATE card_inventory SET status = 'sold' WHERE id = ANY($1::text[])`,
          [selectedCardIds]
        );
        const orderId = generateId("ord");
        await client.query(
          `INSERT INTO orders (id, owner_id, base_name, quantity, bins, price_per_card, total_amount, status, refund_policy, cards)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, 'Completed', 'Refundable', $8::jsonb)`,
          [
            orderId,
            uid,
            primaryBase || "Card Purchase",
            purchasedCards.length,
            JSON.stringify(Array.from(bins)),
            primaryPrice,
            total,
            JSON.stringify(purchasedCards)
          ]
        );
        return { orderId, totalAmount: total, count: purchasedCards.length, nextBalance };
      });
      res.status(201).json(result);
    } catch (err) {
      sendErr(res, err, "Unable to complete card purchase.");
    }
  }
);
storeRouter.get("/orders", requireDbConfigured, requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT * FROM orders WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 100`,
      [req.authUser.id]
    );
    res.json(result.rows.map((r) => mapOrderRow(r)));
  } catch (err) {
    sendErr(res, err, "Unable to load orders.");
  }
});
storeRouter.get(
  "/refund-checks",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    try {
      const result = await query(
        `SELECT created_at FROM refund_checks WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 100`,
        [req.authUser.id]
      );
      res.json(result.rows.map((r) => toIso(r.created_at)));
    } catch (err) {
      sendErr(res, err, "Unable to load refund checks.");
    }
  }
);
function mapDepositRequestRow(r) {
  const method = r.method === "cashapp" || r.method === "chime" || r.method === "paypal" ? r.method : "crypto";
  const status = r.status === "confirmed" || r.status === "expired" || r.status === "rejected" ? r.status : "pending";
  return {
    id: String(r.id),
    ownerId: String(r.owner_id),
    username: String(r.username ?? ""),
    method,
    amount: toNum(r.amount, 0),
    status,
    noteCode: String(r.note_code ?? ""),
    destination: String(r.destination ?? ""),
    coinSymbol: String(r.coin_symbol ?? ""),
    networkLabel: String(r.network_label ?? ""),
    payCurrency: String(r.pay_currency ?? ""),
    payAmount: toNum(r.pay_amount, 0),
    payAddress: String(r.pay_address ?? ""),
    paymentId: String(r.payment_id ?? ""),
    gatewayStatus: String(r.gateway_status ?? ""),
    expiresAt: String(r.expires_at ?? ""),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at)
  };
}
storeRouter.post(
  "/deposit-requests",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const method = req.body?.method === "cashapp" || req.body?.method === "chime" || req.body?.method === "paypal" ? req.body.method : "crypto";
    const amount = Number(req.body?.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e6) {
      res.status(400).json({ error: "Enter a valid deposit amount." });
      return;
    }
    try {
      const uid = req.authUser.id;
      const username = req.authUser.username;
      const ins = await query(
        `INSERT INTO deposit_requests
         (id, owner_id, username, method, amount, status, note_code, destination, coin_symbol,
          network_label, pay_currency, pay_amount, pay_address, payment_id, gateway_status, expires_at)
         VALUES ($1,$2,$3,$4,$5,'pending',$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         RETURNING *`,
        [
          generateId("dep"),
          uid,
          username.slice(0, 40),
          method,
          Number(amount.toFixed(2)),
          String(req.body?.noteCode ?? "").slice(0, 32),
          String(req.body?.destination ?? "").slice(0, 160),
          String(req.body?.coinSymbol ?? "").slice(0, 20),
          String(req.body?.networkLabel ?? "").slice(0, 80),
          String(req.body?.payCurrency ?? "").slice(0, 32),
          Number.isFinite(Number(req.body?.payAmount)) ? Number(req.body.payAmount) : 0,
          String(req.body?.payAddress ?? "").slice(0, 200),
          String(req.body?.paymentId ?? "").slice(0, 64),
          String(req.body?.gatewayStatus ?? "").slice(0, 40),
          String(req.body?.expiresAt ?? "").slice(0, 48)
        ]
      );
      res.status(201).json(mapDepositRequestRow(ins.rows[0]));
    } catch (err) {
      sendErr(res, err, "Unable to create deposit request.");
    }
  }
);
storeRouter.get(
  "/deposit-requests",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    try {
      const result = await query(
        `SELECT * FROM deposit_requests WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 100`,
        [req.authUser.id]
      );
      res.json(result.rows.map((r) => mapDepositRequestRow(r)));
    } catch (err) {
      sendErr(res, err, "Unable to load deposit requests.");
    }
  }
);
storeRouter.get("/deposits", requireDbConfigured, requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, owner_id, user_display, amount, week_start, source, status, created_at
       FROM deposits WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 100`,
      [req.authUser.id]
    );
    res.json(
      result.rows.map((r) => ({
        id: String(r.id),
        ownerId: String(r.owner_id),
        userDisplay: String(r.user_display || "***"),
        amount: toNum(r.amount, 0),
        weekStart: String(r.week_start ?? ""),
        source: r.source === "crypto_deposit" ? "crypto_deposit" : "admin_deposit",
        status: "confirmed",
        createdAt: toIso(r.created_at)
      }))
    );
  } catch (err) {
    sendErr(res, err, "Unable to load confirmed deposits.");
  }
});
function mapLogProductRow(r) {
  return {
    id: String(r.id),
    title: String(r.title ?? "Untitled Product"),
    cardLabel: String(r.card_label ?? "LOG"),
    subtitle: String(r.subtitle ?? ""),
    description: String(r.description ?? ""),
    categoryId: String(r.category_id ?? "general"),
    categoryName: String(r.category_name ?? "General"),
    price: toNum(r.price, 0),
    pricePrefix: r.price_prefix === "from" ? "from" : "exact",
    stock: Math.max(0, Math.floor(toNum(r.stock, 0))),
    soldCount: Math.max(0, Math.floor(toNum(r.sold_count, 0))),
    isHot: Boolean(r.is_hot),
    layoutStyle: r.layout_style === "tile" ? "tile" : "featured",
    accentColor: /^#[0-9a-fA-F]{6}$/.test(String(r.accent_color ?? "")) ? String(r.accent_color) : "#2563eb",
    labelColor: /^#[0-9a-fA-F]{6}$/.test(String(r.label_color ?? "")) ? String(r.label_color) : "#ffffff",
    imageUrl: String(r.image_url ?? ""),
    badgeText: String(r.badge_text ?? ""),
    deliveryNote: String(r.delivery_note ?? ""),
    sortOrder: toNum(r.sort_order, 0),
    active: Boolean(r.active),
    lastOrderId: r.last_order_id ? String(r.last_order_id) : void 0,
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at)
  };
}
function mapLogOrderRow(r) {
  const status = r.status === "Completed" || r.status === "Refunded" ? r.status : "Pending";
  return {
    id: String(r.id),
    ownerId: String(r.owner_id),
    ownerUsername: String(r.owner_username ?? "user"),
    productId: String(r.product_id),
    productTitle: String(r.product_title ?? "Product"),
    categoryName: String(r.category_name ?? "General"),
    quantity: Math.max(1, Math.floor(toNum(r.quantity, 1))),
    unitPrice: toNum(r.unit_price, 0),
    totalAmount: toNum(r.total_amount, 0),
    status,
    deliveryContent: String(r.delivery_content ?? ""),
    deliveryNote: String(r.delivery_note ?? ""),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at)
  };
}
storeRouter.get("/logs/config", requireDbConfigured, requireAuth, async (_req, res) => {
  try {
    const result = await query(
      `SELECT value, updated_at FROM site_settings WHERE key = 'logs_store' LIMIT 1`
    );
    const row = result.rows[0];
    if (!row || !row.value || typeof row.value !== "object") {
      res.json({ ...DEFAULT_LOGS_STORE_CONFIG });
      return;
    }
    const data = row.value;
    res.json({
      heroTitle: typeof data.heroTitle === "string" && data.heroTitle.trim() ? data.heroTitle : DEFAULT_LOGS_STORE_CONFIG.heroTitle,
      heroSubtitle: typeof data.heroSubtitle === "string" ? data.heroSubtitle : DEFAULT_LOGS_STORE_CONFIG.heroSubtitle,
      watermarkPrefix: typeof data.watermarkPrefix === "string" ? data.watermarkPrefix : DEFAULT_LOGS_STORE_CONFIG.watermarkPrefix,
      watermarkSuffix: typeof data.watermarkSuffix === "string" ? data.watermarkSuffix : DEFAULT_LOGS_STORE_CONFIG.watermarkSuffix,
      hotSectionTitle: typeof data.hotSectionTitle === "string" && data.hotSectionTitle.trim() ? data.hotSectionTitle : DEFAULT_LOGS_STORE_CONFIG.hotSectionTitle,
      gridSectionTitle: typeof data.gridSectionTitle === "string" && data.gridSectionTitle.trim() ? data.gridSectionTitle : DEFAULT_LOGS_STORE_CONFIG.gridSectionTitle,
      telegramUrl: typeof data.telegramUrl === "string" ? data.telegramUrl : "",
      showFloatingSupport: typeof data.showFloatingSupport === "boolean" ? data.showFloatingSupport : DEFAULT_LOGS_STORE_CONFIG.showFloatingSupport,
      showBackToTop: typeof data.showBackToTop === "boolean" ? data.showBackToTop : DEFAULT_LOGS_STORE_CONFIG.showBackToTop,
      updatedAt: toIso(row.updated_at)
    });
  } catch (err) {
    sendErr(res, err, "Unable to load storefront settings.");
  }
});
storeRouter.get("/logs/categories", requireDbConfigured, requireAuth, async (_req, res) => {
  try {
    const result = await query(
      `SELECT id, name, slug, sort_order, created_at, updated_at
       FROM log_categories ORDER BY sort_order ASC, name ASC LIMIT 100`
    );
    res.json(
      result.rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        slug: String(r.slug),
        sortOrder: toNum(r.sort_order, 0),
        createdAt: toIso(r.created_at),
        updatedAt: toIso(r.updated_at)
      }))
    );
  } catch (err) {
    sendErr(res, err, "Unable to load log categories.");
  }
});
storeRouter.get("/logs/products", requireDbConfigured, requireAuth, async (_req, res) => {
  try {
    const result = await query(
      `SELECT * FROM log_products
       WHERE active = TRUE
       ORDER BY sort_order ASC, is_hot DESC, created_at DESC
       LIMIT 200`
    );
    res.json(result.rows.map((r) => mapLogProductRow(r)));
  } catch (err) {
    sendErr(res, err, "Unable to load log products.");
  }
});
storeRouter.get("/logs/orders", requireDbConfigured, requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT * FROM log_orders WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 100`,
      [req.authUser.id]
    );
    res.json(result.rows.map((r) => mapLogOrderRow(r)));
  } catch (err) {
    sendErr(res, err, "Unable to load your log orders.");
  }
});
storeRouter.post(
  "/logs/purchase",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const productId = typeof req.body?.productId === "string" ? req.body.productId.trim() : "";
    const quantity = Math.floor(Number(req.body?.quantity));
    if (!productId) {
      res.status(400).json({ error: "Invalid product ID." });
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > LOG_LIMITS.maxQuantityPerOrder) {
      res.status(400).json({ error: `Quantity must be between 1 and ${LOG_LIMITS.maxQuantityPerOrder}.` });
      return;
    }
    try {
      const uid = req.authUser.id;
      const username = req.authUser.username.slice(0, 40);
      const outcome = await withTransaction(async (client) => {
        const prodRes = await client.query(
          `SELECT * FROM log_products WHERE id = $1 FOR UPDATE`,
          [productId]
        );
        const prod = prodRes.rows[0];
        if (!prod) throw new HttpError(404, "This product is no longer available.");
        if (!prod.active) throw new HttpError(400, "This product is currently unavailable.");
        const unitPrice = Number(toNum(prod.price, 0).toFixed(2));
        if (unitPrice <= 0) {
          throw new HttpError(400, "Product pricing is invalid. Contact support.");
        }
        const currentStock = Math.floor(toNum(prod.stock, 0));
        if (currentStock < quantity) {
          throw new HttpError(
            409,
            currentStock <= 0 ? "This item is currently out of stock." : `Only ${currentStock} left in stock.`
          );
        }
        const walletRes = await client.query(
          `SELECT balance FROM wallets WHERE user_id = $1 FOR UPDATE`,
          [uid]
        );
        const currentBalance = Number(toNum(walletRes.rows[0]?.balance, 0).toFixed(2));
        const totalAmount = Number((unitPrice * quantity).toFixed(2));
        if (currentBalance + 1e-4 < totalAmount) {
          throw new HttpError(
            400,
            `Insufficient balance. Need $${totalAmount.toFixed(2)}, have $${currentBalance.toFixed(2)}.`
          );
        }
        const nextBalance = Math.max(0, Number((currentBalance - totalAmount).toFixed(2)));
        const nextStock = currentStock - quantity;
        const orderId = generateId("lgo");
        const orderRes = await client.query(
          `INSERT INTO log_orders
           (id, owner_id, owner_username, product_id, product_title, category_name,
            quantity, unit_price, total_amount, status, delivery_content, delivery_note)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Pending','',$10)
           RETURNING *`,
          [
            orderId,
            uid,
            username,
            productId,
            String(prod.title || "Product").slice(0, LOG_LIMITS.productTitleMax),
            String(prod.category_name || "General").slice(0, LOG_LIMITS.categoryNameMax),
            quantity,
            unitPrice,
            totalAmount,
            String(prod.delivery_note || "").slice(0, LOG_LIMITS.deliveryNoteMax)
          ]
        );
        await client.query(
          `UPDATE log_products
           SET stock = $1, sold_count = sold_count + $2, last_order_id = $3, updated_at = NOW()
           WHERE id = $4`,
          [nextStock, quantity, orderId, productId]
        );
        await client.query(
          `UPDATE wallets
           SET balance = $1, last_log_order_id = $2, updated_at = NOW()
           WHERE user_id = $3`,
          [nextBalance, orderId, uid]
        );
        return {
          order: mapLogOrderRow(orderRes.rows[0]),
          nextBalance,
          nextStock
        };
      });
      res.status(201).json(outcome);
    } catch (err) {
      sendErr(res, err, "Order could not be completed. Please try again.");
    }
  }
);

// src/server/adminRoutes.ts
var adminRouter = express2.Router();
adminRouter.use(requireDbConfigured, requireAdmin);
var toIso2 = (value) => {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value.trim()) return value;
  return (/* @__PURE__ */ new Date()).toISOString();
};
var toNum2 = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
var HttpError2 = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
function sendErr2(res, err, fallback) {
  if (err instanceof HttpError2) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  const pgCode = err?.code || err?.cause?.code;
  if (pgCode === "23505") {
    res.status(409).json({ error: "A record with that unique value already exists." });
    return;
  }
  console.error(fallback, err);
  res.status(500).json({ error: fallback });
}
adminRouter.get("/users", async (_req, res) => {
  try {
    const [usersRes, orderStatsRes] = await Promise.all([
      query(
        `SELECT u.id, u.username, u.email, u.is_admin, u.created_at,
                COALESCE(w.balance, 0) AS balance,
                COALESCE(w.is_vip, FALSE) AS is_vip
         FROM users u
         LEFT JOIN wallets w ON w.user_id = u.id
         ORDER BY u.created_at DESC
         LIMIT 200`
      ),
      query(
        `SELECT owner_id, COUNT(*)::int AS cnt, COALESCE(SUM(total_amount), 0) AS total
         FROM orders GROUP BY owner_id`
      )
    ]);
    const statsMap = /* @__PURE__ */ new Map();
    for (const row of orderStatsRes.rows) {
      statsMap.set(String(row.owner_id), {
        count: toNum2(row.cnt, 0),
        total: Number(toNum2(row.total, 0).toFixed(2))
      });
    }
    res.json(
      usersRes.rows.map((r) => {
        const uid = String(r.id);
        const username = String(r.username);
        const email = r.email ? String(r.email) : null;
        const stats = statsMap.get(uid) ?? { count: 0, total: 0 };
        return {
          uid,
          username,
          email,
          balance: toNum2(r.balance, 0),
          isVip: Boolean(r.is_vip),
          isAdmin: Boolean(r.is_admin) || isBootstrapAdmin(username, email),
          orderCount: stats.count,
          totalSpent: stats.total,
          createdAt: toIso2(r.created_at)
        };
      })
    );
  } catch (err) {
    sendErr2(res, err, "Unable to load users directory.");
  }
});
adminRouter.post("/users/:uid/admin", async (req, res) => {
  const targetUid = String(req.params.uid || "").trim();
  const grantAdmin = req.body?.grantAdmin === true;
  if (!targetUid) {
    res.status(400).json({ error: "Invalid user ID." });
    return;
  }
  try {
    const upd = await query(
      `UPDATE users SET is_admin = $1, updated_at = NOW() WHERE id = $2 RETURNING id`,
      [grantAdmin, targetUid]
    );
    if (upd.rows.length === 0) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to update admin privilege.");
  }
});
adminRouter.post("/users/:uid/wallet", async (req, res) => {
  const targetUid = String(req.params.uid || "").trim();
  const mode = req.body?.mode === "set_balance" ? "set_balance" : "deposit";
  const parsedAmount = Number.parseFloat(String(req.body?.amount ?? ""));
  const isVip = req.body?.isVip === true;
  if (!Number.isFinite(parsedAmount) || parsedAmount > 1e6 || (mode === "deposit" ? parsedAmount <= 0 : parsedAmount < 0)) {
    res.status(400).json({
      error: mode === "deposit" ? "Deposit amount must be greater than $0.00." : "Balance must be $0.00 or higher."
    });
    return;
  }
  const cleanAmount = Number(parsedAmount.toFixed(2));
  try {
    const uRes = await query(
      `SELECT id, username, email FROM users WHERE id = $1 LIMIT 1`,
      [targetUid]
    );
    const targetUser = uRes.rows[0];
    if (!targetUser) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    if (mode === "set_balance") {
      await query(
        `INSERT INTO wallets (user_id, balance, is_vip, updated_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (user_id) DO UPDATE
           SET balance = $2, is_vip = $3, updated_at = NOW()`,
        [targetUid, cleanAmount, isVip]
      );
      res.json({
        nextBalance: cleanAmount,
        depositRecorded: null,
        syncedLeaderboardEntry: null
      });
      return;
    }
    const { startDate: weekStart } = getUtcLeaderboardWeekRange();
    const maskedDisplay = formatMaskedLeaderboardDisplay({
      email: targetUser.email,
      username: targetUser.username
    });
    const lbEntryId = `${weekStart}_${targetUid}`;
    const depositId = generateId("dep");
    const result = await withTransaction(async (client) => {
      const wRes = await client.query(
        `INSERT INTO wallets (user_id, balance, is_vip, updated_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (user_id) DO UPDATE
           SET balance = ROUND((wallets.balance + $2)::numeric, 2),
               is_vip = $3,
               updated_at = NOW()
         RETURNING balance`,
        [targetUid, cleanAmount, isVip]
      );
      const depRes = await client.query(
        `INSERT INTO deposits (id, owner_id, user_display, amount, week_start, source, status)
         VALUES ($1, $2, $3, $4, $5, 'admin_deposit', 'confirmed')
         RETURNING *`,
        [depositId, targetUid, maskedDisplay, cleanAmount, weekStart]
      );
      const lbRes = await client.query(
        `INSERT INTO weekly_leaderboard (id, week_start, user_display, weekly_deposits, is_vip, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (id) DO UPDATE
           SET user_display = $3,
               weekly_deposits = ROUND((weekly_leaderboard.weekly_deposits + $4)::numeric, 2),
               is_vip = $5,
               updated_at = NOW()
         RETURNING *`,
        [lbEntryId, weekStart, maskedDisplay, cleanAmount, isVip]
      );
      return {
        nextBalance: toNum2(wRes.rows[0]?.balance, cleanAmount),
        depositRow: depRes.rows[0],
        lbRow: lbRes.rows[0]
      };
    });
    res.json({
      nextBalance: result.nextBalance,
      depositRecorded: {
        id: String(result.depositRow.id),
        ownerId: String(result.depositRow.owner_id),
        userDisplay: String(result.depositRow.user_display),
        amount: toNum2(result.depositRow.amount, cleanAmount),
        weekStart,
        source: "admin_deposit",
        status: "confirmed",
        createdAt: toIso2(result.depositRow.created_at)
      },
      syncedLeaderboardEntry: {
        id: lbEntryId,
        weekStart,
        userDisplay: maskedDisplay,
        weeklyDeposits: toNum2(result.lbRow.weekly_deposits, cleanAmount),
        isVip,
        updatedAt: toIso2(result.lbRow.updated_at)
      }
    });
  } catch (err) {
    sendErr2(res, err, "Unable to update user wallet.");
  }
});
adminRouter.get("/deposits", async (_req, res) => {
  try {
    const result = await query(
      `SELECT id, owner_id, user_display, amount, week_start, source, status, created_at
       FROM deposits ORDER BY created_at DESC LIMIT 150`
    );
    res.json(
      result.rows.map((r) => ({
        id: String(r.id),
        ownerId: String(r.owner_id),
        userDisplay: String(r.user_display || "***"),
        amount: toNum2(r.amount, 0),
        weekStart: String(r.week_start ?? ""),
        source: r.source === "crypto_deposit" ? "crypto_deposit" : "admin_deposit",
        status: "confirmed",
        createdAt: toIso2(r.created_at)
      }))
    );
  } catch (err) {
    sendErr2(res, err, "Unable to load deposits.");
  }
});
adminRouter.get("/deposit-requests", async (_req, res) => {
  try {
    const result = await query(
      `SELECT * FROM deposit_requests ORDER BY created_at DESC LIMIT 200`
    );
    res.json(result.rows.map((r) => mapDepositRequestRow(r)));
  } catch (err) {
    sendErr2(res, err, "Unable to load deposit requests.");
  }
});
adminRouter.post("/deposit-requests/:id/status", async (req, res) => {
  const id = String(req.params.id || "");
  const status = req.body?.status === "expired" || req.body?.status === "rejected" ? req.body.status : "pending";
  const gatewayStatus = typeof req.body?.gatewayStatus === "string" ? req.body.gatewayStatus.slice(0, 40) : void 0;
  try {
    if (gatewayStatus !== void 0) {
      await query(
        `UPDATE deposit_requests SET status = $1, gateway_status = $2, updated_at = NOW() WHERE id = $3`,
        [status, gatewayStatus, id]
      );
    } else {
      await query(
        `UPDATE deposit_requests SET status = $1, updated_at = NOW() WHERE id = $2`,
        [status, id]
      );
    }
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to update deposit request status.");
  }
});
adminRouter.post("/deposit-requests/:id/approve", async (req, res) => {
  const id = String(req.params.id || "");
  const emailHint = typeof req.body?.email === "string" ? req.body.email : null;
  try {
    const { startDate: weekStart } = getUtcLeaderboardWeekRange();
    const outcome = await withTransaction(async (client) => {
      const reqRes = await client.query(
        `SELECT * FROM deposit_requests WHERE id = $1 FOR UPDATE`,
        [id]
      );
      const dReq = reqRes.rows[0];
      if (!dReq) throw new HttpError2(404, "Deposit request not found.");
      if (dReq.status === "confirmed") {
        throw new HttpError2(409, "This deposit request has already been credited.");
      }
      const ownerId = String(dReq.owner_id);
      const amount = Number(toNum2(dReq.amount, 0).toFixed(2));
      const method = String(dReq.method);
      const source = method === "crypto" ? "crypto_deposit" : "admin_deposit";
      const maskedDisplay = formatMaskedLeaderboardDisplay({
        email: emailHint,
        username: String(dReq.username || "")
      });
      const lbEntryId = `${weekStart}_${ownerId}`;
      await client.query(
        `UPDATE deposit_requests
         SET status = 'confirmed', gateway_status = $1, updated_at = NOW()
         WHERE id = $2`,
        [method === "crypto" ? "finished" : "verified", id]
      );
      const wRes = await client.query(
        `INSERT INTO wallets (user_id, balance, is_vip, updated_at)
         VALUES ($1, $2, FALSE, NOW())
         ON CONFLICT (user_id) DO UPDATE
           SET balance = ROUND((wallets.balance + $2)::numeric, 2),
               updated_at = NOW()
         RETURNING is_vip`,
        [ownerId, amount]
      );
      const isVip = Boolean(wRes.rows[0]?.is_vip);
      const depRes = await client.query(
        `INSERT INTO deposits (id, owner_id, user_display, amount, week_start, source, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'confirmed')
         RETURNING *`,
        [generateId("dep"), ownerId, maskedDisplay, amount, weekStart, source]
      );
      const lbRes = await client.query(
        `INSERT INTO weekly_leaderboard (id, week_start, user_display, weekly_deposits, is_vip, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (id) DO UPDATE
           SET user_display = $3,
               weekly_deposits = ROUND((weekly_leaderboard.weekly_deposits + $4)::numeric, 2),
               is_vip = $5,
               updated_at = NOW()
         RETURNING *`,
        [lbEntryId, weekStart, maskedDisplay, amount, isVip]
      );
      return {
        depositRecord: {
          id: String(depRes.rows[0].id),
          ownerId,
          userDisplay: maskedDisplay,
          amount,
          weekStart,
          source,
          status: "confirmed",
          createdAt: toIso2(depRes.rows[0].created_at)
        },
        leaderboardEntry: {
          id: lbEntryId,
          weekStart,
          userDisplay: maskedDisplay,
          weeklyDeposits: toNum2(lbRes.rows[0].weekly_deposits, amount),
          isVip,
          updatedAt: toIso2(lbRes.rows[0].updated_at)
        }
      };
    });
    res.json(outcome);
  } catch (err) {
    sendErr2(res, err, "Unable to approve deposit request.");
  }
});
adminRouter.get("/leaderboard", async (_req, res) => {
  try {
    const result = await query(
      `SELECT id, week_start, user_display, weekly_deposits, is_vip, updated_at
       FROM weekly_leaderboard
       ORDER BY week_start DESC, weekly_deposits DESC
       LIMIT 100`
    );
    res.json(
      result.rows.map((r) => ({
        id: String(r.id),
        weekStart: String(r.week_start),
        userDisplay: String(r.user_display),
        weeklyDeposits: toNum2(r.weekly_deposits, 0),
        isVip: Boolean(r.is_vip),
        updatedAt: toIso2(r.updated_at)
      }))
    );
  } catch (err) {
    sendErr2(res, err, "Unable to load leaderboard entries.");
  }
});
adminRouter.post("/leaderboard", async (req, res) => {
  const weekStart = typeof req.body?.weekStart === "string" ? req.body.weekStart.trim() : "";
  const userDisplay = typeof req.body?.userDisplay === "string" ? req.body.userDisplay.trim() : "";
  const deposits = Number.parseFloat(String(req.body?.weeklyDeposits ?? ""));
  const isVip = req.body?.isVip === true;
  const entryId = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : generateId("lb");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
    res.status(400).json({ error: "Week start must use YYYY-MM-DD format." });
    return;
  }
  if (userDisplay.length < 3 || userDisplay.length > 160) {
    res.status(400).json({ error: "Display name must be between 3 and 160 characters." });
    return;
  }
  if (!Number.isFinite(deposits) || deposits < 0) {
    res.status(400).json({ error: "Weekly deposits must be a non-negative USD amount." });
    return;
  }
  try {
    const cleanDeposits = Number(deposits.toFixed(2));
    const result = await query(
      `INSERT INTO weekly_leaderboard (id, week_start, user_display, weekly_deposits, is_vip, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (id) DO UPDATE
         SET week_start = $2, user_display = $3, weekly_deposits = $4, is_vip = $5, updated_at = NOW()
       RETURNING *`,
      [entryId, weekStart, userDisplay, cleanDeposits, isVip]
    );
    const r = result.rows[0];
    res.json({
      id: String(r.id),
      weekStart: String(r.week_start),
      userDisplay: String(r.user_display),
      weeklyDeposits: toNum2(r.weekly_deposits, cleanDeposits),
      isVip: Boolean(r.is_vip),
      updatedAt: toIso2(r.updated_at)
    });
  } catch (err) {
    sendErr2(res, err, "Unable to save leaderboard entry.");
  }
});
adminRouter.delete("/leaderboard/:id", async (req, res) => {
  try {
    await query(`DELETE FROM weekly_leaderboard WHERE id = $1`, [String(req.params.id || "")]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to delete leaderboard entry.");
  }
});
adminRouter.post("/leaderboard/sync", async (req, res) => {
  const targetWeek = typeof req.body?.weekStart === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.body.weekStart) ? req.body.weekStart : getUtcLeaderboardWeekRange().startDate;
  try {
    const [depRes, wRes] = await Promise.all([
      query(`SELECT * FROM deposits WHERE week_start = $1 LIMIT 300`, [targetWeek]),
      query(`SELECT user_id, is_vip FROM wallets LIMIT 300`)
    ]);
    const vipByUid = /* @__PURE__ */ new Map();
    for (const w of wRes.rows) vipByUid.set(String(w.user_id), Boolean(w.is_vip));
    const deposits = depRes.rows.map((r) => ({
      id: String(r.id),
      ownerId: String(r.owner_id),
      userDisplay: String(r.user_display || "***"),
      amount: toNum2(r.amount, 0),
      weekStart: targetWeek,
      source: r.source === "crypto_deposit" ? "crypto_deposit" : "admin_deposit",
      status: "confirmed",
      createdAt: toIso2(r.created_at)
    }));
    const aggregated = aggregateDepositsForLeaderboard(deposits, targetWeek, vipByUid);
    if (aggregated.length > 0) {
      await withTransaction(async (client) => {
        for (const item of aggregated) {
          await client.query(
            `INSERT INTO weekly_leaderboard (id, week_start, user_display, weekly_deposits, is_vip, updated_at)
             VALUES ($1, $2, $3, $4, $5, NOW())
             ON CONFLICT (id) DO UPDATE
               SET user_display = $3, weekly_deposits = $4, is_vip = $5, updated_at = NOW()`,
            [item.entryId, item.weekStart, item.userDisplay, item.weeklyDeposits, item.isVip]
          );
        }
      });
    }
    const listRes = await query(
      `SELECT id, week_start, user_display, weekly_deposits, is_vip, updated_at
       FROM weekly_leaderboard ORDER BY week_start DESC, weekly_deposits DESC LIMIT 100`
    );
    res.json(
      listRes.rows.map((r) => ({
        id: String(r.id),
        weekStart: String(r.week_start),
        userDisplay: String(r.user_display),
        weeklyDeposits: toNum2(r.weekly_deposits, 0),
        isVip: Boolean(r.is_vip),
        updatedAt: toIso2(r.updated_at)
      }))
    );
  } catch (err) {
    sendErr2(res, err, "Unable to sync weekly leaderboard.");
  }
});
adminRouter.get("/redeem-codes", async (_req, res) => {
  try {
    const result = await query(
      `SELECT code, amount, redeemed_by, redeemed_at, created_at
       FROM redeem_codes ORDER BY created_at DESC LIMIT 150`
    );
    res.json(
      result.rows.map((r) => ({
        code: String(r.code),
        amount: toNum2(r.amount, 0),
        createdAt: toIso2(r.created_at),
        redeemedBy: r.redeemed_by ? String(r.redeemed_by) : null,
        redeemedAt: r.redeemed_at ? toIso2(r.redeemed_at) : null
      }))
    );
  } catch (err) {
    sendErr2(res, err, "Unable to load redeem codes.");
  }
});
adminRouter.post("/redeem-codes", async (req, res) => {
  const check = validateRedeemCodeCreateInput({
    code: String(req.body?.code ?? ""),
    amount: String(req.body?.amount ?? "")
  });
  if (!check.valid) {
    res.status(400).json({ error: check.message });
    return;
  }
  try {
    const ins = await query(
      `INSERT INTO redeem_codes (code, amount) VALUES ($1, $2)
       ON CONFLICT (code) DO NOTHING
       RETURNING code, amount, created_at`,
      [check.normalizedCode, check.parsedAmount]
    );
    if (ins.rows.length === 0) {
      res.status(409).json({ error: "This redeem code already exists." });
      return;
    }
    const r = ins.rows[0];
    res.status(201).json({
      code: String(r.code),
      amount: toNum2(r.amount, check.parsedAmount),
      createdAt: toIso2(r.created_at),
      redeemedBy: null,
      redeemedAt: null
    });
  } catch (err) {
    sendErr2(res, err, "Unable to create redeem code.");
  }
});
adminRouter.post("/redeem-codes/bulk", async (req, res) => {
  const check = validateBulkRedeemCodeCreateInput({
    codes: Array.isArray(req.body?.codes) ? req.body.codes : [],
    amount: String(req.body?.amount ?? "")
  });
  if (!check.valid) {
    res.status(400).json({ error: check.message });
    return;
  }
  try {
    const existingRes = await query(
      `SELECT code FROM redeem_codes WHERE code = ANY($1::text[])`,
      [check.normalizedCodes]
    );
    const existingSet = new Set(existingRes.rows.map((r) => String(r.code)));
    const toCreate = check.normalizedCodes.filter((c) => !existingSet.has(c));
    const skippedExisting = check.normalizedCodes.filter((c) => existingSet.has(c));
    if (toCreate.length === 0) {
      res.status(409).json({ error: "All specified codes already exist." });
      return;
    }
    await withTransaction(async (client) => {
      for (const code of toCreate) {
        await client.query(`INSERT INTO redeem_codes (code, amount) VALUES ($1, $2)`, [
          code,
          check.parsedAmount
        ]);
      }
    });
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    res.status(201).json({
      created: toCreate.map((code) => ({
        code,
        amount: check.parsedAmount,
        createdAt: nowIso,
        redeemedBy: null,
        redeemedAt: null
      })),
      skippedExisting
    });
  } catch (err) {
    sendErr2(res, err, "Unable to bulk create redeem codes.");
  }
});
adminRouter.delete("/redeem-codes/:code", async (req, res) => {
  try {
    await query(`DELETE FROM redeem_codes WHERE code = $1`, [String(req.params.code || "")]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to delete redeem code.");
  }
});
adminRouter.get("/partner-applications", async (_req, res) => {
  try {
    const result = await query(
      `SELECT * FROM partner_applications ORDER BY updated_at DESC LIMIT 100`
    );
    res.json(result.rows.map((r) => mapPartnerAppRow(r)));
  } catch (err) {
    sendErr2(res, err, "Unable to load partner applications.");
  }
});
adminRouter.post("/partner-applications/:id/status", async (req, res) => {
  const id = String(req.params.id || "");
  const status = req.body?.status === "approved" ? "approved" : "rejected";
  try {
    const result = await query(
      `UPDATE partner_applications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [status, id]
    );
    if (!result.rows[0]) {
      res.status(404).json({ error: "Application not found." });
      return;
    }
    res.json(mapPartnerAppRow(result.rows[0]));
  } catch (err) {
    sendErr2(res, err, "Unable to update application status.");
  }
});
adminRouter.post("/partner-applications/:id/messages", async (req, res) => {
  const id = String(req.params.id || "");
  const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
  const check = validatePartnerChatMessage({ body, attachmentNames: [] });
  if (!check.valid) {
    res.status(400).json({ error: check.message });
    return;
  }
  try {
    const updated = await withTransaction(async (client) => {
      const aRes = await client.query(
        `SELECT * FROM partner_applications WHERE id = $1 FOR UPDATE`,
        [id]
      );
      const appRow = aRes.rows[0];
      if (!appRow) throw new HttpError2(404, "Application not found.");
      if (appRow.status !== "pending") {
        throw new HttpError2(400, "Chat is closed once an application is approved or rejected.");
      }
      await client.query(
        `INSERT INTO partner_application_messages (id, application_id, owner_id, sender_role, body, attachment_names)
         VALUES ($1, $2, $3, 'admin', $4, '[]'::jsonb)`,
        [generateId("adm"), id, String(appRow.owner_id), body]
      );
      const uRes = await client.query(
        `UPDATE partner_applications SET message_count = message_count + 1, updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [id]
      );
      return uRes.rows[0];
    });
    res.json(mapPartnerAppRow(updated));
  } catch (err) {
    sendErr2(res, err, "Unable to send admin reply.");
  }
});
adminRouter.get("/tickets", async (_req, res) => {
  try {
    const result = await query(`SELECT * FROM tickets ORDER BY updated_at DESC LIMIT 100`);
    res.json(result.rows.map((r) => mapTicketRow(r)));
  } catch (err) {
    sendErr2(res, err, "Unable to load tickets.");
  }
});
adminRouter.post("/tickets/:id/status", async (req, res) => {
  const id = String(req.params.id || "");
  const status = req.body?.status === "closed" ? "closed" : "open";
  try {
    const result = await query(
      `UPDATE tickets
       SET status = $1,
           closed_at = CASE WHEN $1 = 'closed' THEN NOW() ELSE NULL END,
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );
    if (!result.rows[0]) {
      res.status(404).json({ error: "Ticket not found." });
      return;
    }
    res.json(mapTicketRow(result.rows[0]));
  } catch (err) {
    sendErr2(res, err, "Unable to update ticket status.");
  }
});
adminRouter.post("/tickets/:id/messages", async (req, res) => {
  const id = String(req.params.id || "");
  const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
  if (!body || body.length > 2e3) {
    res.status(400).json({ error: "Reply must be between 1 and 2000 characters." });
    return;
  }
  try {
    const updated = await withTransaction(async (client) => {
      const tRes = await client.query(`SELECT * FROM tickets WHERE id = $1 FOR UPDATE`, [id]);
      const tRow = tRes.rows[0];
      if (!tRow) throw new HttpError2(404, "Ticket not found.");
      await client.query(
        `INSERT INTO ticket_messages (id, ticket_id, owner_id, sender_role, body)
         VALUES ($1, $2, $3, 'admin', $4)`,
        [generateId("adm"), id, String(tRow.owner_id), body]
      );
      const uRes = await client.query(
        `UPDATE tickets SET message_count = message_count + 1, updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [id]
      );
      return uRes.rows[0];
    });
    res.json(mapTicketRow(updated));
  } catch (err) {
    sendErr2(res, err, "Unable to send ticket reply.");
  }
});
adminRouter.get("/card-bases", async (_req, res) => {
  try {
    const result = await query(
      `SELECT id, name, refundable, valid_rate, created_at
       FROM card_bases ORDER BY created_at DESC LIMIT 150`
    );
    res.json(
      result.rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        refundable: Boolean(r.refundable),
        validRate: toNum2(r.valid_rate, 80),
        createdAt: toIso2(r.created_at)
      }))
    );
  } catch (err) {
    sendErr2(res, err, "Unable to load card bases.");
  }
});
adminRouter.post("/card-bases", async (req, res) => {
  const check = validateCardBaseName(String(req.body?.name ?? ""));
  if (!check.valid) {
    res.status(400).json({ error: check.message });
    return;
  }
  try {
    const dup = await query(`SELECT id FROM card_bases WHERE LOWER(name) = LOWER($1) LIMIT 1`, [
      check.normalizedName
    ]);
    if (dup.rows.length > 0) {
      res.status(409).json({ error: `Base "${check.normalizedName}" already exists.` });
      return;
    }
    const ins = await query(
      `INSERT INTO card_bases (id, name, refundable, valid_rate)
       VALUES ($1, $2, TRUE, 80) RETURNING *`,
      [generateId("base"), check.normalizedName]
    );
    const r = ins.rows[0];
    res.status(201).json({
      id: String(r.id),
      name: String(r.name),
      refundable: Boolean(r.refundable),
      validRate: toNum2(r.valid_rate, 80),
      createdAt: toIso2(r.created_at)
    });
  } catch (err) {
    sendErr2(res, err, "Unable to create card base.");
  }
});
adminRouter.put("/card-bases/:id", async (req, res) => {
  const id = String(req.params.id || "");
  const check = validateCardBaseName(String(req.body?.name ?? ""));
  if (!check.valid) {
    res.status(400).json({ error: check.message });
    return;
  }
  const rateNum = Number(req.body?.validRate);
  const validRate = Number.isFinite(rateNum) ? Math.max(0, Math.min(100, Math.round(rateNum))) : 80;
  const refundable = req.body?.refundable !== false;
  try {
    await query(
      `UPDATE card_bases SET name = $1, refundable = $2, valid_rate = $3 WHERE id = $4`,
      [check.normalizedName, refundable, validRate, id]
    );
    res.json({ id, name: check.normalizedName, refundable, validRate });
  } catch (err) {
    sendErr2(res, err, "Unable to update card base.");
  }
});
adminRouter.delete("/card-bases/:id", async (req, res) => {
  try {
    await query(`DELETE FROM card_bases WHERE id = $1`, [String(req.params.id || "")]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to delete card base.");
  }
});
adminRouter.get("/cards", async (_req, res) => {
  try {
    const result = await query(`SELECT * FROM card_inventory ORDER BY created_at DESC LIMIT 500`);
    res.json(result.rows.map((r) => mapCardRow(r)));
  } catch (err) {
    sendErr2(res, err, "Unable to load card inventory.");
  }
});
function buildCardValues(input, parsedPrice) {
  return [
    String(input.last4 ?? "").trim(),
    String(input.bin ?? "").trim(),
    String(input.brand ?? "").trim().toUpperCase().slice(0, 40),
    String(input.type ?? "").trim().toUpperCase().slice(0, 40),
    String(input.level ?? "").trim().toUpperCase().slice(0, 60),
    String(input.issuer ?? "").trim().slice(0, 160),
    String(input.country ?? "").trim().toUpperCase().slice(0, 40),
    String(input.city ?? "").trim().slice(0, 80),
    (String(input.state ?? "").trim() || "-").slice(0, 40),
    String(input.zip ?? "").trim().slice(0, 24),
    String(input.baseName ?? "").trim().slice(0, 160),
    Number(parsedPrice.toFixed(2)),
    Boolean(input.refundable),
    Boolean(input.hasEmail),
    Boolean(input.hasPhone),
    Boolean(input.hasName),
    Boolean(input.hasFullAddress),
    Boolean(input.hasDob),
    Boolean(input.hasSsn),
    Boolean(input.hasIpAddress),
    Boolean(input.hasUserAgent)
  ];
}
adminRouter.post("/cards", async (req, res) => {
  const input = req.body ?? {};
  const check = validateNewCardListingInput(input);
  if (!check.valid) {
    res.status(400).json({ error: check.message });
    return;
  }
  try {
    const ins = await query(
      `INSERT INTO card_inventory
       (id, last4, bin, brand, type, level, issuer, country, city, state, zip, base_name,
        price_per_card, refundable, has_email, has_phone, has_name, has_full_address,
        has_dob, has_ssn, has_ip_address, has_user_agent, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,'available')
       RETURNING *`,
      [generateId("crd"), ...buildCardValues(input, check.parsedPrice)]
    );
    res.status(201).json(mapCardRow(ins.rows[0]));
  } catch (err) {
    sendErr2(res, err, "Unable to add card listing.");
  }
});
adminRouter.post("/cards/bulk", async (req, res) => {
  const inputs = Array.isArray(req.body?.inputs) ? req.body.inputs : [];
  if (inputs.length === 0) {
    res.status(400).json({ error: "Provide at least one valid card listing to add." });
    return;
  }
  if (inputs.length > MAX_BULK_CARDS) {
    res.status(400).json({ error: `Bulk card import is limited to ${MAX_BULK_CARDS} cards per batch.` });
    return;
  }
  const validated = [];
  for (let i = 0; i < inputs.length; i += 1) {
    const check = validateNewCardListingInput(inputs[i]);
    if (!check.valid) {
      res.status(400).json({ error: `Row ${i + 1}: ${check.message}` });
      return;
    }
    validated.push([generateId("crd"), ...buildCardValues(inputs[i], check.parsedPrice)]);
  }
  try {
    const created = await withTransaction(async (client) => {
      const rows = [];
      for (const vals of validated) {
        const ins = await client.query(
          `INSERT INTO card_inventory
           (id, last4, bin, brand, type, level, issuer, country, city, state, zip, base_name,
            price_per_card, refundable, has_email, has_phone, has_name, has_full_address,
            has_dob, has_ssn, has_ip_address, has_user_agent, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,'available')
           RETURNING *`,
          vals
        );
        rows.push(mapCardRow(ins.rows[0]));
      }
      return rows;
    });
    res.status(201).json(created);
  } catch (err) {
    sendErr2(res, err, "Unable to bulk add cards.");
  }
});
adminRouter.post("/cards/:id/status", async (req, res) => {
  const status = req.body?.status === "sold" ? "sold" : "available";
  try {
    const upd = await query(
      `UPDATE card_inventory SET status = $1 WHERE id = $2 RETURNING *`,
      [status, String(req.params.id || "")]
    );
    if (!upd.rows[0]) {
      res.status(404).json({ error: "Card listing not found." });
      return;
    }
    res.json(mapCardRow(upd.rows[0]));
  } catch (err) {
    sendErr2(res, err, "Unable to update card status.");
  }
});
adminRouter.delete("/cards/:id", async (req, res) => {
  try {
    await query(`DELETE FROM card_inventory WHERE id = $1`, [String(req.params.id || "")]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to delete card listing.");
  }
});
adminRouter.post("/cards/clear", async (req, res) => {
  const cardIds = Array.isArray(req.body?.cardIds) ? req.body.cardIds : [];
  const baseIds = Array.isArray(req.body?.baseIds) ? req.body.baseIds : [];
  try {
    await withTransaction(async (client) => {
      if (cardIds.length > 0) {
        await client.query(`DELETE FROM card_inventory WHERE id = ANY($1::text[])`, [cardIds]);
      }
      if (baseIds.length > 0) {
        await client.query(`DELETE FROM card_bases WHERE id = ANY($1::text[])`, [baseIds]);
      }
    });
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to clear card inventory.");
  }
});
adminRouter.post("/cards/bin-metadata", async (req, res) => {
  const updates = Array.isArray(req.body?.updates) ? req.body.updates : [];
  if (updates.length === 0) {
    res.json({ ok: true });
    return;
  }
  try {
    await withTransaction(async (client) => {
      for (const item of updates) {
        await client.query(
          `UPDATE card_inventory
           SET brand = $1, type = $2, level = $3, issuer = $4, country = $5
           WHERE id = $6`,
          [
            String(item.brand ?? "").trim().toUpperCase().slice(0, 40),
            String(item.type ?? "").trim().toUpperCase().slice(0, 40),
            String(item.level ?? "").trim().toUpperCase().slice(0, 60),
            String(item.issuer ?? "").trim().slice(0, 160),
            String(item.country ?? "").trim().toUpperCase().slice(0, 40),
            String(item.id ?? "")
          ]
        );
      }
    });
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to update card BIN metadata.");
  }
});
adminRouter.get("/orders", async (_req, res) => {
  try {
    const result = await query(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 150`);
    res.json(result.rows.map((r) => mapOrderRow(r)));
  } catch (err) {
    sendErr2(res, err, "Unable to load orders.");
  }
});
adminRouter.post("/orders/:id/status", async (req, res) => {
  const status = req.body?.status === "Pending" || req.body?.status === "Refunded" ? req.body.status : "Completed";
  try {
    await query(`UPDATE orders SET status = $1 WHERE id = $2`, [
      status,
      String(req.params.id || "")
    ]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to update order status.");
  }
});
adminRouter.post("/orders/:id/refund", async (req, res) => {
  const orderId = String(req.params.id || "");
  const cleanAmount = Number(Number(req.body?.amount).toFixed(2));
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
    res.status(400).json({ error: "Refund amount must be greater than $0.00." });
    return;
  }
  try {
    const nextBalance = await withTransaction(async (client) => {
      const oRes = await client.query(`SELECT * FROM orders WHERE id = $1 FOR UPDATE`, [orderId]);
      const order = oRes.rows[0];
      if (!order) throw new HttpError2(404, "Order not found.");
      if (order.status === "Refunded") {
        throw new HttpError2(409, "Order is already marked as refunded.");
      }
      await client.query(`UPDATE orders SET status = 'Refunded' WHERE id = $1`, [orderId]);
      const wRes = await client.query(
        `INSERT INTO wallets (user_id, balance, is_vip, updated_at)
         VALUES ($1, $2, FALSE, NOW())
         ON CONFLICT (user_id) DO UPDATE
           SET balance = ROUND((wallets.balance + $2)::numeric, 2),
               updated_at = NOW()
         RETURNING balance`,
        [String(order.owner_id), cleanAmount]
      );
      return toNum2(wRes.rows[0]?.balance, cleanAmount);
    });
    res.json({ nextBalance });
  } catch (err) {
    sendErr2(res, err, "Unable to refund order.");
  }
});
adminRouter.get("/deletion-requests", async (_req, res) => {
  try {
    const result = await query(
      `SELECT user_id, username, status, created_at, updated_at
       FROM account_deletion_requests ORDER BY created_at DESC LIMIT 100`
    );
    res.json(
      result.rows.map((r) => ({
        userId: String(r.user_id),
        ownerId: String(r.user_id),
        username: String(r.username),
        status: r.status === "approved" || r.status === "rejected" ? r.status : "pending",
        createdAt: toIso2(r.created_at),
        updatedAt: toIso2(r.updated_at)
      }))
    );
  } catch (err) {
    sendErr2(res, err, "Unable to load deletion requests.");
  }
});
adminRouter.post("/deletion-requests/:uid/status", async (req, res) => {
  const status = req.body?.status === "approved" ? "approved" : "rejected";
  try {
    await query(
      `UPDATE account_deletion_requests SET status = $1, updated_at = NOW() WHERE user_id = $2`,
      [status, String(req.params.uid || "")]
    );
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to update deletion request.");
  }
});
adminRouter.get("/announcements", async (_req, res) => {
  try {
    const result = await query(
      `SELECT * FROM announcements ORDER BY created_at DESC LIMIT 100`
    );
    res.json(
      result.rows.map((r) => ({
        id: String(r.id),
        message: String(r.message ?? ""),
        link: String(r.link ?? ""),
        bannerColor: String(r.banner_color || "#be123c"),
        active: Boolean(r.active),
        createdAt: toIso2(r.created_at),
        updatedAt: toIso2(r.updated_at)
      }))
    );
  } catch (err) {
    sendErr2(res, err, "Unable to load announcements.");
  }
});
adminRouter.post("/announcements", async (req, res) => {
  const check = validateAnnouncementInput({
    message: String(req.body?.message ?? ""),
    link: String(req.body?.link ?? ""),
    bannerColor: String(req.body?.bannerColor ?? "#be123c")
  });
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }
  try {
    const ins = await query(
      `INSERT INTO announcements (id, message, link, banner_color, active)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        generateId("ann"),
        check.message,
        check.link,
        check.bannerColor,
        req.body?.active !== false
      ]
    );
    const r = ins.rows[0];
    res.status(201).json({
      id: String(r.id),
      message: String(r.message),
      link: String(r.link),
      bannerColor: String(r.banner_color),
      active: Boolean(r.active),
      createdAt: toIso2(r.created_at),
      updatedAt: toIso2(r.updated_at)
    });
  } catch (err) {
    sendErr2(res, err, "Unable to create announcement.");
  }
});
adminRouter.post("/announcements/:id/toggle", async (req, res) => {
  try {
    await query(
      `UPDATE announcements SET active = $1, updated_at = NOW() WHERE id = $2`,
      [req.body?.active === true, String(req.params.id || "")]
    );
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to toggle announcement.");
  }
});
adminRouter.delete("/announcements/:id", async (req, res) => {
  try {
    await query(`DELETE FROM announcements WHERE id = $1`, [String(req.params.id || "")]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to delete announcement.");
  }
});
adminRouter.get("/discount-codes", async (_req, res) => {
  try {
    const result = await query(
      `SELECT * FROM discount_codes ORDER BY created_at DESC LIMIT 150`
    );
    res.json(
      result.rows.map((r) => ({
        code: String(r.code),
        type: r.type === "fixed" ? "fixed" : "percent",
        value: toNum2(r.value, 0),
        minOrder: toNum2(r.min_order, 0),
        maxUses: toNum2(r.max_uses, 1),
        usedCount: toNum2(r.used_count, 0),
        expiresAt: String(r.expires_at ?? ""),
        active: r.active !== false,
        createdAt: toIso2(r.created_at),
        updatedAt: toIso2(r.updated_at)
      }))
    );
  } catch (err) {
    sendErr2(res, err, "Unable to load discount codes.");
  }
});
adminRouter.post("/discount-codes", async (req, res) => {
  const check = validateDiscountCodeInput({
    code: String(req.body?.code ?? ""),
    type: req.body?.type === "fixed" ? "fixed" : "percent",
    value: String(req.body?.value ?? ""),
    minOrder: String(req.body?.minOrder ?? ""),
    maxUses: String(req.body?.maxUses ?? ""),
    expiresAt: String(req.body?.expiresAt ?? "")
  });
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }
  try {
    const ins = await query(
      `INSERT INTO discount_codes (code, type, value, min_order, max_uses, used_count, expires_at, active)
       VALUES ($1, $2, $3, $4, $5, 0, $6, TRUE)
       ON CONFLICT (code) DO UPDATE
         SET type = $2, value = $3, min_order = $4, max_uses = $5, expires_at = $6, active = TRUE, updated_at = NOW()
       RETURNING *`,
      [check.code, check.type, check.value, check.minOrder, check.maxUses, check.expiresAt]
    );
    const r = ins.rows[0];
    res.status(201).json({
      code: String(r.code),
      type: r.type === "fixed" ? "fixed" : "percent",
      value: toNum2(r.value, check.value),
      minOrder: toNum2(r.min_order, check.minOrder),
      maxUses: toNum2(r.max_uses, check.maxUses),
      usedCount: toNum2(r.used_count, 0),
      expiresAt: String(r.expires_at ?? ""),
      active: Boolean(r.active),
      createdAt: toIso2(r.created_at),
      updatedAt: toIso2(r.updated_at)
    });
  } catch (err) {
    sendErr2(res, err, "Unable to save discount code.");
  }
});
adminRouter.post("/discount-codes/:code/toggle", async (req, res) => {
  try {
    await query(
      `UPDATE discount_codes SET active = $1, updated_at = NOW() WHERE code = $2`,
      [req.body?.active === true, String(req.params.code || "")]
    );
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to toggle discount code.");
  }
});
adminRouter.delete("/discount-codes/:code", async (req, res) => {
  try {
    await query(`DELETE FROM discount_codes WHERE code = $1`, [String(req.params.code || "")]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to delete discount code.");
  }
});
adminRouter.get("/settings", async (_req, res) => {
  try {
    const result = await query(
      `SELECT value, updated_at FROM site_settings WHERE key = 'config' LIMIT 1`
    );
    const row = result.rows[0];
    res.json(mergeSiteSettings(row?.value, row?.updated_at));
  } catch (err) {
    sendErr2(res, err, "Unable to load site settings.");
  }
});
adminRouter.put("/settings", async (req, res) => {
  try {
    const payload = {
      paymentMethods: req.body?.paymentMethods ?? {},
      featureVisibility: req.body?.featureVisibility ?? {}
    };
    const result = await query(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ('config', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = $1::jsonb, updated_at = NOW()
       RETURNING value, updated_at`,
      [JSON.stringify(payload)]
    );
    res.json(mergeSiteSettings(result.rows[0]?.value, result.rows[0]?.updated_at));
  } catch (err) {
    sendErr2(res, err, "Unable to save site settings.");
  }
});
adminRouter.get("/logs/categories", async (_req, res) => {
  try {
    const result = await query(
      `SELECT id, name, slug, sort_order, created_at, updated_at
       FROM log_categories ORDER BY sort_order ASC, name ASC LIMIT 100`
    );
    res.json(
      result.rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        slug: String(r.slug),
        sortOrder: toNum2(r.sort_order, 0),
        createdAt: toIso2(r.created_at),
        updatedAt: toIso2(r.updated_at)
      }))
    );
  } catch (err) {
    sendErr2(res, err, "Unable to load log categories.");
  }
});
adminRouter.post("/logs/categories", async (req, res) => {
  const check = validateLogCategoryInput({
    name: String(req.body?.name ?? ""),
    sortOrder: req.body?.sortOrder ?? 0
  });
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }
  try {
    const ins = await query(
      `INSERT INTO log_categories (id, name, slug, sort_order)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [generateId("cat"), check.name, check.slug, check.sortOrder]
    );
    const r = ins.rows[0];
    res.status(201).json({
      id: String(r.id),
      name: String(r.name),
      slug: String(r.slug),
      sortOrder: toNum2(r.sort_order, 0),
      createdAt: toIso2(r.created_at),
      updatedAt: toIso2(r.updated_at)
    });
  } catch (err) {
    sendErr2(res, err, "Unable to create log category.");
  }
});
adminRouter.put("/logs/categories/:id", async (req, res) => {
  const id = String(req.params.id || "");
  const check = validateLogCategoryInput({
    name: String(req.body?.name ?? ""),
    sortOrder: req.body?.sortOrder ?? 0
  });
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }
  try {
    const upd = await query(
      `UPDATE log_categories SET name = $1, slug = $2, sort_order = $3, updated_at = NOW()
       WHERE id = $4 RETURNING *`,
      [check.name, check.slug, check.sortOrder, id]
    );
    const r = upd.rows[0];
    res.json({
      id,
      name: check.name,
      slug: check.slug,
      sortOrder: check.sortOrder,
      updatedAt: r ? toIso2(r.updated_at) : (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (err) {
    sendErr2(res, err, "Unable to update log category.");
  }
});
adminRouter.delete("/logs/categories/:id", async (req, res) => {
  try {
    await query(`DELETE FROM log_categories WHERE id = $1`, [String(req.params.id || "")]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to delete log category.");
  }
});
adminRouter.get("/logs/products", async (_req, res) => {
  try {
    const result = await query(
      `SELECT * FROM log_products
       ORDER BY sort_order ASC, is_hot DESC, created_at DESC LIMIT 300`
    );
    res.json(result.rows.map((r) => mapLogProductRow(r)));
  } catch (err) {
    sendErr2(res, err, "Unable to load log products.");
  }
});
adminRouter.post("/logs/products", async (req, res) => {
  const check = validateLogProductInput(req.body);
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }
  const d = check.data;
  try {
    const ins = await query(
      `INSERT INTO log_products
       (id, title, card_label, subtitle, description, category_id, category_name,
        price, price_prefix, stock, sold_count, is_hot, layout_style, accent_color,
        label_color, image_url, badge_text, delivery_note, sort_order, active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,0,$11,$12,$13,$14,$15,$16,$17,$18,$19)
       RETURNING *`,
      [
        generateId("lpr"),
        d.title,
        d.cardLabel,
        d.subtitle,
        d.description,
        d.categoryId,
        d.categoryName,
        d.price,
        d.pricePrefix,
        d.stock,
        d.isHot,
        d.layoutStyle,
        d.accentColor,
        d.labelColor,
        d.imageUrl,
        d.badgeText,
        d.deliveryNote,
        d.sortOrder,
        d.active
      ]
    );
    res.status(201).json(mapLogProductRow(ins.rows[0]));
  } catch (err) {
    sendErr2(res, err, "Unable to create log product.");
  }
});
adminRouter.put("/logs/products/:id", async (req, res) => {
  const id = String(req.params.id || "");
  const check = validateLogProductInput(req.body);
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }
  const d = check.data;
  try {
    const upd = await query(
      `UPDATE log_products
       SET title=$1, card_label=$2, subtitle=$3, description=$4, category_id=$5, category_name=$6,
           price=$7, price_prefix=$8, stock=$9, is_hot=$10, layout_style=$11, accent_color=$12,
           label_color=$13, image_url=$14, badge_text=$15, delivery_note=$16, sort_order=$17,
           active=$18, updated_at=NOW()
       WHERE id=$19 RETURNING *`,
      [
        d.title,
        d.cardLabel,
        d.subtitle,
        d.description,
        d.categoryId,
        d.categoryName,
        d.price,
        d.pricePrefix,
        d.stock,
        d.isHot,
        d.layoutStyle,
        d.accentColor,
        d.labelColor,
        d.imageUrl,
        d.badgeText,
        d.deliveryNote,
        d.sortOrder,
        d.active,
        id
      ]
    );
    if (!upd.rows[0]) {
      res.status(404).json({ error: "Product not found." });
      return;
    }
    res.json(mapLogProductRow(upd.rows[0]));
  } catch (err) {
    sendErr2(res, err, "Unable to update log product.");
  }
});
adminRouter.post("/logs/products/:id/active", async (req, res) => {
  try {
    await query(`UPDATE log_products SET active = $1, updated_at = NOW() WHERE id = $2`, [
      req.body?.active === true,
      String(req.params.id || "")
    ]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to update product visibility.");
  }
});
adminRouter.post("/logs/products/:id/hot", async (req, res) => {
  try {
    await query(`UPDATE log_products SET is_hot = $1, updated_at = NOW() WHERE id = $2`, [
      req.body?.isHot === true,
      String(req.params.id || "")
    ]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to update featured status.");
  }
});
adminRouter.delete("/logs/products/:id", async (req, res) => {
  try {
    await query(`DELETE FROM log_products WHERE id = $1`, [String(req.params.id || "")]);
    res.json({ ok: true });
  } catch (err) {
    sendErr2(res, err, "Unable to delete log product.");
  }
});
adminRouter.post("/logs/seed-starter", async (_req, res) => {
  try {
    const result = await withTransaction(async (client) => {
      const existingCatsRes = await client.query(
        `SELECT id, name, slug, sort_order, created_at, updated_at FROM log_categories`
      );
      const categoryBySlug = /* @__PURE__ */ new Map();
      const allCategories = existingCatsRes.rows.map((r) => {
        const c = {
          id: String(r.id),
          name: String(r.name),
          slug: String(r.slug),
          sortOrder: toNum2(r.sort_order, 0),
          createdAt: toIso2(r.created_at),
          updatedAt: toIso2(r.updated_at)
        };
        categoryBySlug.set(c.slug, c);
        return c;
      });
      for (const starter of STARTER_LOG_CATEGORIES) {
        const slug = slugifyCategoryName(starter.name);
        if (categoryBySlug.has(slug)) continue;
        const ins = await client.query(
          `INSERT INTO log_categories (id, name, slug, sort_order)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (slug) DO NOTHING
           RETURNING *`,
          [generateId("cat"), starter.name, slug, starter.sortOrder]
        );
        if (ins.rows[0]) {
          const r = ins.rows[0];
          const nextCat = {
            id: String(r.id),
            name: String(r.name),
            slug: String(r.slug),
            sortOrder: toNum2(r.sort_order, 0),
            createdAt: toIso2(r.created_at),
            updatedAt: toIso2(r.updated_at)
          };
          categoryBySlug.set(slug, nextCat);
          allCategories.push(nextCat);
        }
      }
      const createdProducts = [];
      for (const starterProd of STARTER_LOG_PRODUCTS) {
        const cat = categoryBySlug.get(starterProd.categorySlug);
        const { categorySlug: _slug, ...rest } = starterProd;
        const checked = validateLogProductInput({
          ...rest,
          categoryId: cat ? cat.id : "general",
          categoryName: cat ? cat.name : "General"
        });
        if (!checked.valid) continue;
        const d = checked.data;
        const ins = await client.query(
          `INSERT INTO log_products
           (id, title, card_label, subtitle, description, category_id, category_name,
            price, price_prefix, stock, sold_count, is_hot, layout_style, accent_color,
            label_color, image_url, badge_text, delivery_note, sort_order, active)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,0,$11,$12,$13,$14,$15,$16,$17,$18,$19)
           RETURNING *`,
          [
            generateId("lpr"),
            d.title,
            d.cardLabel,
            d.subtitle,
            d.description,
            d.categoryId,
            d.categoryName,
            d.price,
            d.pricePrefix,
            d.stock,
            d.isHot,
            d.layoutStyle,
            d.accentColor,
            d.labelColor,
            d.imageUrl,
            d.badgeText,
            d.deliveryNote,
            d.sortOrder,
            d.active
          ]
        );
        createdProducts.push(mapLogProductRow(ins.rows[0]));
      }
      return {
        categories: allCategories.sort(
          (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
        ),
        products: createdProducts
      };
    });
    res.status(201).json(result);
  } catch (err) {
    sendErr2(res, err, "Unable to load starter catalog.");
  }
});
adminRouter.get("/logs/orders", async (_req, res) => {
  try {
    const result = await query(
      `SELECT * FROM log_orders ORDER BY created_at DESC LIMIT 200`
    );
    res.json(result.rows.map((r) => mapLogOrderRow(r)));
  } catch (err) {
    sendErr2(res, err, "Unable to load log orders.");
  }
});
adminRouter.put("/logs/orders/:id", async (req, res) => {
  const id = String(req.params.id || "");
  const status = req.body?.status === "Completed" || req.body?.status === "Refunded" ? req.body.status : "Pending";
  const deliveryContent = String(req.body?.deliveryContent ?? "").slice(
    0,
    LOG_LIMITS.deliveryContentMax
  );
  const deliveryNote = String(req.body?.deliveryNote ?? "").slice(
    0,
    LOG_LIMITS.deliveryNoteMax
  );
  try {
    const upd = await query(
      `UPDATE log_orders
       SET status = $1, delivery_content = $2, delivery_note = $3, updated_at = NOW()
       WHERE id = $4 RETURNING updated_at`,
      [status, deliveryContent, deliveryNote, id]
    );
    res.json({
      updatedAt: upd.rows[0] ? toIso2(upd.rows[0].updated_at) : (/* @__PURE__ */ new Date()).toISOString(),
      deliveryContent,
      deliveryNote
    });
  } catch (err) {
    sendErr2(res, err, "Unable to update log order.");
  }
});
adminRouter.post("/logs/orders/:id/refund", async (req, res) => {
  const orderId = String(req.params.id || "");
  try {
    const outcome = await withTransaction(async (client) => {
      const oRes = await client.query(
        `SELECT * FROM log_orders WHERE id = $1 FOR UPDATE`,
        [orderId]
      );
      const order = oRes.rows[0];
      if (!order) throw new HttpError2(404, "Log order not found.");
      if (order.status === "Refunded") {
        throw new HttpError2(409, "This order has already been refunded.");
      }
      const totalAmount = Number(toNum2(order.total_amount, 0).toFixed(2));
      if (totalAmount <= 0) {
        throw new HttpError2(400, "Order refund metadata is invalid.");
      }
      const upd = await client.query(
        `UPDATE log_orders SET status = 'Refunded', updated_at = NOW()
         WHERE id = $1 RETURNING updated_at`,
        [orderId]
      );
      const wRes = await client.query(
        `INSERT INTO wallets (user_id, balance, is_vip, updated_at)
         VALUES ($1, $2, FALSE, NOW())
         ON CONFLICT (user_id) DO UPDATE
           SET balance = ROUND((wallets.balance + $2)::numeric, 2),
               updated_at = NOW()
         RETURNING balance`,
        [String(order.owner_id), totalAmount]
      );
      return {
        nextBalance: toNum2(wRes.rows[0]?.balance, totalAmount),
        updatedAt: toIso2(upd.rows[0]?.updated_at)
      };
    });
    res.json(outcome);
  } catch (err) {
    sendErr2(res, err, "Unable to refund log order.");
  }
});
adminRouter.put("/logs/config", async (req, res) => {
  const check = validateLogsStoreConfigInput(req.body);
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }
  try {
    const result = await query(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ('logs_store', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = $1::jsonb, updated_at = NOW()
       RETURNING updated_at`,
      [JSON.stringify(check.data)]
    );
    res.json({
      ...check.data,
      updatedAt: toIso2(result.rows[0]?.updated_at)
    });
  } catch (err) {
    sendErr2(res, err, "Unable to save storefront settings.");
  }
});

// src/server/authRoutes.ts
import express3 from "express";

// src/lib/validation.ts
var USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;
var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var MIN_PASSWORD_LENGTH = 8;
var MAX_PASSWORD_LENGTH = 128;
function normalizeUsername(input) {
  return input.trim().toLowerCase();
}
function normalizeEmail(input) {
  return input.trim().toLowerCase();
}
function validateUsername(raw) {
  const value = raw.trim();
  if (!value) {
    return { valid: false, message: "Username is required." };
  }
  if (value.length < 3 || value.length > 24) {
    return {
      valid: false,
      message: "Username must be between 3 and 24 characters."
    };
  }
  if (!USERNAME_PATTERN.test(value)) {
    return {
      valid: false,
      message: "Use only lowercase letters, numbers, and underscores."
    };
  }
  return { valid: true };
}
function validateIdentifier(raw) {
  const value = raw.trim();
  if (!value) {
    return { valid: false, message: "Enter your username or email." };
  }
  if (value.length > 160) {
    return { valid: false, message: "Username or email is too long." };
  }
  if (value.includes("@")) {
    if (!EMAIL_PATTERN.test(value)) {
      return { valid: false, message: "Enter a valid email address." };
    }
    return { valid: true };
  }
  return { valid: true };
}
function validateEmail(raw) {
  const value = normalizeEmail(raw);
  if (!value) {
    return { valid: false, message: "Email address is required." };
  }
  if (value.length > 160 || !EMAIL_PATTERN.test(value)) {
    return { valid: false, message: "Enter a valid email address." };
  }
  return { valid: true };
}
function validatePassword(raw) {
  if (!raw) {
    return { valid: false, message: "Password is required." };
  }
  if (raw.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
    };
  }
  if (raw.length > MAX_PASSWORD_LENGTH) {
    return {
      valid: false,
      message: `Password must be at most ${MAX_PASSWORD_LENGTH} characters.`
    };
  }
  return { valid: true };
}
function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) {
    return { valid: false, message: "Confirm your password." };
  }
  if (password !== confirmPassword) {
    return { valid: false, message: "Passwords do not match." };
  }
  return { valid: true };
}

// src/server/authRoutes.ts
var authRouter = express3.Router();
var toIso3 = (value) => {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value.trim()) return value;
  return (/* @__PURE__ */ new Date()).toISOString();
};
function mapAuthUserResponse(row, session) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    isAdmin: Boolean(row.is_admin) || isBootstrapAdmin(row.username, row.email),
    createdAt: toIso3(row.created_at),
    authSource: "supabase",
    session
  };
}
function sendRouteError(res, err, fallback) {
  const code = err?.code;
  if (code === "DB_NOT_CONFIGURED") {
    res.status(503).json({
      code: "DB_NOT_CONFIGURED",
      error: "Supabase database is not configured yet. Set DATABASE_URL in your environment variables."
    });
    return;
  }
  console.error(fallback, err);
  res.status(500).json({ error: fallback });
}
authRouter.post(
  "/register",
  requireDbConfigured,
  rateLimitAuth(15, 6e4),
  async (req, res) => {
    const rawUsername = typeof req.body?.username === "string" ? req.body.username : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const confirmPassword = typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";
    const acceptTerms = req.body?.acceptTerms === true;
    const rawReferralCode = typeof req.body?.referralCode === "string" ? req.body.referralCode : "";
    const normalized = normalizeUsername(rawUsername);
    const uCheck = validateUsername(normalized);
    if (!uCheck.valid) {
      res.status(400).json({ error: uCheck.message });
      return;
    }
    const pCheck = validatePassword(password);
    if (!pCheck.valid) {
      res.status(400).json({ error: pCheck.message });
      return;
    }
    const cCheck = validateConfirmPassword(password, confirmPassword);
    if (!cCheck.valid) {
      res.status(400).json({ error: cCheck.message });
      return;
    }
    if (!acceptTerms) {
      res.status(400).json({ error: "You must accept the Terms of Service and Privacy Policy." });
      return;
    }
    try {
      const existing = await query(
        `SELECT id FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1`,
        [normalized]
      );
      if (existing.rows.length > 0) {
        res.status(409).json({ error: "That username is already taken. Try a different one." });
        return;
      }
      const userId = generateId("usr");
      const passwordHash = hashPassword(password);
      const grantBootstrapAdmin = isBootstrapAdmin(normalized, null);
      const createdRow = await withTransaction(async (client) => {
        const userRes = await client.query(
          `INSERT INTO users (id, username, email, password_hash, is_admin)
           VALUES ($1, $2, NULL, $3, $4)
           RETURNING id, username, email, is_admin, created_at`,
          [userId, normalized, passwordHash, grantBootstrapAdmin]
        );
        await client.query(
          `INSERT INTO wallets (user_id, balance, is_vip) VALUES ($1, 0, FALSE)`,
          [userId]
        );
        const baseRef = deriveReferralCode(userId);
        const candidates = [
          baseRef,
          `${baseRef}${userId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 4)}`.slice(0, 16)
        ];
        for (const candidate of candidates) {
          if (!isValidReferralCodeFormat(candidate)) continue;
          const inserted = await client.query(
            `INSERT INTO referral_codes (code, owner_id)
             VALUES ($1, $2)
             ON CONFLICT (code) DO NOTHING
             RETURNING code`,
            [candidate, userId]
          );
          if (inserted.rows.length > 0) break;
        }
        if (rawReferralCode.trim()) {
          const cleanRef = normalizeReferralCode(rawReferralCode);
          if (isValidReferralCodeFormat(cleanRef)) {
            const refOwner = await client.query(
              `SELECT owner_id FROM referral_codes WHERE code = $1 LIMIT 1`,
              [cleanRef]
            );
            const referrerId = refOwner.rows[0]?.owner_id;
            if (referrerId && referrerId !== userId) {
              await client.query(
                `INSERT INTO referrals (referred_id, referrer_id, referral_code, status, deposit_total, reward_total)
                 VALUES ($1, $2, $3, 'pending', 0, 0)
                 ON CONFLICT (referred_id) DO NOTHING`,
                [userId, referrerId, cleanRef]
              );
            }
          }
        }
        return userRes.rows[0];
      });
      const session = await createSessionForUser(createdRow.id, false);
      res.status(201).json({
        token: session.token,
        user: mapAuthUserResponse(createdRow, {
          rememberMe: false,
          expiresAt: session.expiresAt
        })
      });
    } catch (err) {
      const pgCode = err?.code || err?.cause?.code;
      if (pgCode === "23505") {
        res.status(409).json({ error: "That username is already taken. Try a different one." });
        return;
      }
      sendRouteError(res, err, "Unable to create account right now.");
    }
  }
);
authRouter.post(
  "/login",
  requireDbConfigured,
  rateLimitAuth(20, 6e4),
  async (req, res) => {
    const identifier = typeof req.body?.identifier === "string" ? req.body.identifier : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const rememberMe = req.body?.rememberMe === true;
    const idCheck = validateIdentifier(identifier);
    if (!idCheck.valid) {
      res.status(400).json({ error: idCheck.message });
      return;
    }
    if (!password) {
      res.status(400).json({ error: "Enter your password." });
      return;
    }
    const normalized = identifier.trim().toLowerCase();
    try {
      const result = await query(
        normalized.includes("@") ? `SELECT id, username, email, password_hash, is_admin, created_at
             FROM users
             WHERE LOWER(email) = $1
             LIMIT 1` : `SELECT id, username, email, password_hash, is_admin, created_at
             FROM users
             WHERE LOWER(username) = $1
             LIMIT 1`,
        [normalized]
      );
      const userRow = result.rows[0];
      if (!userRow || !verifyPassword(password, userRow.password_hash)) {
        res.status(401).json({ error: "Invalid username, email, or password." });
        return;
      }
      const session = await createSessionForUser(userRow.id, rememberMe);
      res.json({
        token: session.token,
        user: mapAuthUserResponse(userRow, {
          rememberMe,
          expiresAt: session.expiresAt
        })
      });
    } catch (err) {
      sendRouteError(res, err, "Unable to sign in right now.");
    }
  }
);
authRouter.post("/logout", requireDbConfigured, requireAuth, async (req, res) => {
  try {
    if (req.authTokenHash) {
      await revokeSessionByHash(req.authTokenHash);
    }
    res.json({ ok: true });
  } catch (err) {
    sendRouteError(res, err, "Unable to sign out right now.");
  }
});
authRouter.get("/me", requireDbConfigured, requireAuth, (req, res) => {
  const user = req.authUser;
  res.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      isAdmin: user.isAdmin,
      createdAt: user.createdAt,
      authSource: "supabase",
      session: user.session
    }
  });
});
authRouter.post(
  "/forgot-password",
  requireDbConfigured,
  rateLimitAuth(10, 6e4),
  (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email : "";
    const check = validateEmail(email);
    if (!check.valid) {
      res.status(400).json({ error: check.message });
      return;
    }
    res.json({
      message: "If an account matches that email, contact support on Telegram with your username to complete a password reset."
    });
  }
);
authRouter.post("/password", requireDbConfigured, requireAuth, async (req, res) => {
  const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
  const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
  const confirmPassword = typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";
  if (!currentPassword) {
    res.status(400).json({ error: "Enter your current password." });
    return;
  }
  const pCheck = validatePassword(newPassword);
  if (!pCheck.valid) {
    res.status(400).json({ error: pCheck.message });
    return;
  }
  const cCheck = validateConfirmPassword(newPassword, confirmPassword);
  if (!cCheck.valid) {
    res.status(400).json({ error: cCheck.message });
    return;
  }
  try {
    const userRes = await query(
      `SELECT password_hash FROM users WHERE id = $1 LIMIT 1`,
      [req.authUser.id]
    );
    const row = userRes.rows[0];
    if (!row || !verifyPassword(currentPassword, row.password_hash)) {
      res.status(400).json({ error: "Current password is incorrect." });
      return;
    }
    const nextHash = hashPassword(newPassword);
    await query(
      `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
      [nextHash, req.authUser.id]
    );
    if (req.authTokenHash) {
      await query(
        `DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2`,
        [req.authUser.id, req.authTokenHash]
      );
    }
    res.json({ message: "Password updated successfully." });
  } catch (err) {
    sendRouteError(res, err, "Unable to update password right now.");
  }
});
authRouter.get("/security", requireDbConfigured, requireAuth, async (req, res) => {
  try {
    const uid = req.authUser.id;
    const [uRes, dRes] = await Promise.all([
      query(
        `SELECT email, two_factor_enabled FROM users WHERE id = $1 LIMIT 1`,
        [uid]
      ),
      query(
        `SELECT status, created_at FROM account_deletion_requests WHERE user_id = $1 LIMIT 1`,
        [uid]
      )
    ]);
    const uRow = uRes.rows[0];
    const dRow = dRes.rows[0];
    const deletionStatus = dRow?.status === "approved" || dRow?.status === "rejected" ? dRow.status : dRow ? "pending" : "none";
    res.json({
      twoFactorEnabled: Boolean(uRow?.two_factor_enabled),
      email: uRow?.email ?? null,
      deletionRequestStatus: deletionStatus,
      deletionRequestedAt: dRow ? toIso3(dRow.created_at) : null
    });
  } catch (err) {
    sendRouteError(res, err, "Unable to load account security settings.");
  }
});
authRouter.put("/email", requireDbConfigured, requireAuth, async (req, res) => {
  const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  let nextEmail = null;
  if (rawEmail) {
    const check = validateEmail(rawEmail);
    if (!check.valid) {
      res.status(400).json({ error: check.message });
      return;
    }
    nextEmail = normalizeEmail(rawEmail);
  }
  try {
    const result = await query(
      `UPDATE users SET email = $1, updated_at = NOW() WHERE id = $2
       RETURNING id, username, email, created_at, updated_at`,
      [nextEmail, req.authUser.id]
    );
    const row = result.rows[0];
    res.json({
      uid: row.id,
      username: row.username,
      email: row.email,
      createdAt: toIso3(row.created_at),
      updatedAt: toIso3(row.updated_at)
    });
  } catch (err) {
    const pgCode = err?.code || err?.cause?.code;
    if (pgCode === "23505") {
      res.status(409).json({ error: "That email address is already linked to another account." });
      return;
    }
    sendRouteError(res, err, "Unable to update email address.");
  }
});
authRouter.put("/2fa", requireDbConfigured, requireAuth, async (req, res) => {
  const enabled = req.body?.enabled === true;
  const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim() : void 0;
  let nextEmail = void 0;
  if (rawEmail !== void 0) {
    if (rawEmail) {
      const check = validateEmail(rawEmail);
      if (!check.valid) {
        res.status(400).json({ error: check.message });
        return;
      }
      nextEmail = normalizeEmail(rawEmail);
    } else if (enabled) {
      res.status(400).json({ error: "Enter a valid email address to enable email 2FA." });
      return;
    }
  }
  try {
    const uid = req.authUser.id;
    const result = nextEmail !== void 0 ? await query(
      `UPDATE users SET two_factor_enabled = $1, email = $2, updated_at = NOW()
             WHERE id = $3
             RETURNING two_factor_enabled, email`,
      [enabled, nextEmail, uid]
    ) : await query(
      `UPDATE users SET two_factor_enabled = $1, updated_at = NOW()
             WHERE id = $2
             RETURNING two_factor_enabled, email`,
      [enabled, uid]
    );
    const row = result.rows[0];
    res.json({
      twoFactorEnabled: Boolean(row?.two_factor_enabled),
      email: row?.email ?? null
    });
  } catch (err) {
    const pgCode = err?.code || err?.cause?.code;
    if (pgCode === "23505") {
      res.status(409).json({ error: "That email address is already linked to another account." });
      return;
    }
    sendRouteError(res, err, "Unable to update two-factor authentication.");
  }
});
authRouter.post(
  "/deletion-request",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!password) {
      res.status(400).json({ error: "Enter your password to confirm your deletion request." });
      return;
    }
    try {
      const uid = req.authUser.id;
      const uRes = await query(
        `SELECT password_hash, username FROM users WHERE id = $1 LIMIT 1`,
        [uid]
      );
      const row = uRes.rows[0];
      if (!row || !verifyPassword(password, row.password_hash)) {
        res.status(400).json({ error: "Password is incorrect." });
        return;
      }
      await query(
        `INSERT INTO account_deletion_requests (user_id, username, status, created_at, updated_at)
         VALUES ($1, $2, 'pending', NOW(), NOW())
         ON CONFLICT (user_id) DO UPDATE
           SET status = 'pending', updated_at = NOW()`,
        [uid, row.username]
      );
      res.json({ ok: true });
    } catch (err) {
      sendRouteError(res, err, "Unable to submit account deletion request.");
    }
  }
);
authRouter.delete(
  "/deletion-request",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    try {
      await query(`DELETE FROM account_deletion_requests WHERE user_id = $1`, [
        req.authUser.id
      ]);
      res.json({ ok: true });
    } catch (err) {
      sendRouteError(res, err, "Unable to cancel deletion request.");
    }
  }
);
authRouter.delete(
  "/account",
  requireDbConfigured,
  requireAuth,
  async (req, res) => {
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!password) {
      res.status(400).json({ error: "Enter your password to confirm account deletion." });
      return;
    }
    try {
      const uid = req.authUser.id;
      const uRes = await query(
        `SELECT password_hash FROM users WHERE id = $1 LIMIT 1`,
        [uid]
      );
      const row = uRes.rows[0];
      if (!row || !verifyPassword(password, row.password_hash)) {
        res.status(400).json({ error: "Password is incorrect." });
        return;
      }
      await query(`DELETE FROM users WHERE id = $1`, [uid]);
      res.json({ ok: true });
    } catch (err) {
      sendRouteError(res, err, "Unable to delete account right now.");
    }
  }
);

// src/server/app.ts
dotenv.config();
var ALLOWED_PAY_CURRENCIES = /* @__PURE__ */ new Set([
  "btc",
  "ltc",
  "eth",
  "usdttrc20",
  "usdterc20",
  "usdtbsc",
  "usdtsol",
  "usdcerc20",
  "usdcsol",
  "sol",
  "trx",
  "doge",
  "bch",
  "ton"
]);
async function verifySessionBearerToken(req) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) return null;
    return {
      uid: auth.user.id,
      email: auth.user.email,
      isAdmin: auth.user.isAdmin
    };
  } catch {
    return null;
  }
}
function getNowPaymentsBaseUrl() {
  return process.env.NOWPAYMENTS_SANDBOX === "true" ? "https://api-sandbox.nowpayments.io/v1" : "https://api.nowpayments.io/v1";
}
function getNowPaymentsApiKey() {
  return (process.env.NOWPAYMENTS_API_KEY || "").trim();
}
function getNowPaymentsIpnSecret() {
  return (process.env.NOWPAYMENTS_IPN_SECRET || "").trim();
}
function sortObjectDeep(value) {
  if (Array.isArray(value)) {
    return value.map(sortObjectDeep);
  }
  if (value && typeof value === "object") {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = sortObjectDeep(value[key]);
    }
    return sorted;
  }
  return value;
}
var verifiedIpnCache = /* @__PURE__ */ new Map();
function pruneIpnCache() {
  if (verifiedIpnCache.size <= 500) return;
  const cutoff = Date.now() - 24 * 60 * 60 * 1e3;
  for (const [key, val] of verifiedIpnCache.entries()) {
    if (val.updatedAt < cutoff) {
      verifiedIpnCache.delete(key);
    }
  }
}
function extractNowPaymentsError(payload, fallback) {
  if (payload && typeof payload === "object") {
    const obj = payload;
    if (typeof obj.message === "string" && obj.message.trim()) {
      return obj.message.trim();
    }
    if (typeof obj.error === "string" && obj.error.trim()) {
      return obj.error.trim();
    }
  }
  return fallback;
}
var binCache = /* @__PURE__ */ new Map();
function normalizeCountryCode(raw) {
  const upper = raw.trim().toUpperCase();
  if (!upper) return "";
  if (upper === "US" || upper === "USA") return "USA";
  if (upper === "GB" || upper === "GBR" || upper === "UK") return "UK";
  return upper.slice(0, 40);
}
function normalizeBrandName(raw) {
  const upper = raw.trim().toUpperCase();
  if (!upper) return "";
  if (upper.includes("MASTER")) return "MASTERCARD";
  if (upper.includes("AMERICAN EXPRESS") || upper === "AMEX") return "AMEX";
  if (upper.includes("VISA")) return "VISA";
  if (upper.includes("DISCOVER")) return "DISCOVER";
  if (upper.includes("DINERS")) return "DINERS";
  if (upper.includes("JCB")) return "JCB";
  if (upper.includes("UNION")) return "UNIONPAY";
  if (upper.includes("MAESTRO")) return "MAESTRO";
  if (upper.includes("MIR")) return "MIR";
  return upper.slice(0, 40);
}
function normalizeCardType(raw) {
  const upper = raw.trim().toUpperCase();
  if (!upper) return "";
  if (upper.includes("DEBIT")) return "DEBIT";
  if (upper.includes("PREPAID")) return "PREPAID";
  if (upper.includes("CHARGE")) return "CHARGE";
  if (upper.includes("CREDIT")) return "CREDIT";
  return upper.slice(0, 40);
}
function normalizeCardLevel(raw, brand) {
  let cleaned = raw.trim().toUpperCase();
  if (!cleaned) return "";
  if (brand && cleaned.startsWith(`${brand} `)) {
    cleaned = cleaned.slice(brand.length).trim();
  }
  cleaned = cleaned.replace(/^\/+/, "").trim();
  if (!cleaned || cleaned === brand) return "";
  return cleaned.slice(0, 60);
}
function pruneBinCache() {
  if (binCache.size <= 5e3) return;
  const now = Date.now();
  for (const [key, val] of binCache.entries()) {
    if (val.expiresAt <= now) {
      binCache.delete(key);
    }
  }
  if (binCache.size > 5e3) {
    const oldest = Array.from(binCache.keys()).slice(0, binCache.size - 4e3);
    for (const k of oldest) binCache.delete(k);
  }
}
async function lookupSingleBin(bin) {
  const cached = binCache.get(bin);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  let result = null;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5e3);
    const res = await fetch(`https://data.handyapi.com/bin/${bin}`, {
      signal: controller.signal
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (data?.Status === "SUCCESS") {
        const brand = normalizeBrandName(data.Scheme || "");
        const type = normalizeCardType(data.Type || "");
        const level = normalizeCardLevel(data.CardTier || "", brand);
        const issuer = (data.Issuer || "").trim().slice(0, 160);
        const country = normalizeCountryCode(data.Country?.A2 || "");
        if (brand || type || country || issuer) {
          result = { bin, brand, type, level, issuer, country, source: "handyapi" };
        }
      }
    }
  } catch {
  }
  if (!result) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5e3);
      const res = await fetch(`https://lookup.binlist.net/${bin}`, {
        headers: { "Accept-Version": "3" },
        signal: controller.signal
      });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        const brand = normalizeBrandName(data.scheme || "");
        const type = normalizeCardType(data.type || "");
        const level = normalizeCardLevel(data.brand || "", brand);
        const issuer = (data.bank?.name || "").trim().slice(0, 160);
        const country = normalizeCountryCode(data.country?.alpha2 || "");
        if (brand || type || country || issuer) {
          result = { bin, brand, type, level, issuer, country, source: "binlist" };
        }
      }
    } catch {
    }
  }
  pruneBinCache();
  binCache.set(bin, {
    data: result,
    expiresAt: Date.now() + (result ? 24 * 60 * 60 * 1e3 : 10 * 60 * 1e3)
  });
  return result;
}
var apiRouter = express4.Router();
apiRouter.get("/health", (_req, res) => {
  res.json({ ok: true, databaseConfigured: isDatabaseConfigured() });
});
apiRouter.use("/auth", authRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use(storeRouter);
apiRouter.get("/nowpayments/config", (_req, res) => {
  res.json({
    configured: Boolean(getNowPaymentsApiKey()),
    sandbox: process.env.NOWPAYMENTS_SANDBOX === "true",
    ipnConfigured: Boolean(getNowPaymentsIpnSecret())
  });
});
apiRouter.post("/nowpayments/estimate", async (req, res) => {
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    res.status(503).json({
      configured: false,
      error: "NOWPayments API key is not configured yet."
    });
    return;
  }
  const amount = Number(req.body?.amount);
  const payCurrency = typeof req.body?.payCurrency === "string" ? req.body.payCurrency.trim().toLowerCase() : "";
  if (!Number.isFinite(amount) || amount < 1 || amount > 1e4 || !ALLOWED_PAY_CURRENCIES.has(payCurrency)) {
    res.status(400).json({ error: "Enter a valid amount and currency." });
    return;
  }
  try {
    const url = new URL(`${getNowPaymentsBaseUrl()}/estimate`);
    url.searchParams.set("amount", amount.toFixed(2));
    url.searchParams.set("currency_from", "usd");
    url.searchParams.set("currency_to", payCurrency);
    const npRes = await fetch(url.toString(), {
      headers: { "x-api-key": apiKey }
    });
    const data = await npRes.json().catch(() => null);
    if (!npRes.ok || !data) {
      res.status(502).json({
        error: extractNowPaymentsError(data, "Unable to estimate crypto amount.")
      });
      return;
    }
    res.json({
      estimatedAmount: Number(data.estimated_amount) || 0,
      currency: payCurrency
    });
  } catch {
    res.status(502).json({ error: "Unable to reach NOWPayments right now." });
  }
});
apiRouter.post("/nowpayments/create-payment", async (req, res) => {
  const caller = await verifySessionBearerToken(req);
  if (!caller) {
    res.status(401).json({ error: "Please sign in to create a deposit invoice." });
    return;
  }
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    res.status(503).json({
      configured: false,
      error: "NOWPayments is not configured yet. Add NOWPAYMENTS_API_KEY in Settings \u2192 Secrets to enable live crypto invoices."
    });
    return;
  }
  const amount = Number(req.body?.amount);
  const payCurrency = typeof req.body?.payCurrency === "string" ? req.body.payCurrency.trim().toLowerCase() : "";
  const rawOrderDesc = typeof req.body?.orderDescription === "string" ? req.body.orderDescription.trim().slice(0, 120) : "rulf.pro wallet deposit";
  if (!Number.isFinite(amount) || amount < 1 || amount > 1e4) {
    res.status(400).json({ error: "Deposit amount must be between $1 and $10,000." });
    return;
  }
  if (!ALLOWED_PAY_CURRENCIES.has(payCurrency)) {
    res.status(400).json({ error: "Unsupported cryptocurrency or network." });
    return;
  }
  const orderId = `${caller.uid}_${Date.now()}_${crypto2.randomBytes(4).toString("hex")}`;
  const body = {
    price_amount: Number(amount.toFixed(2)),
    price_currency: "usd",
    pay_currency: payCurrency,
    order_id: orderId,
    order_description: rawOrderDesc
  };
  const appUrl = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
  if (appUrl.startsWith("https://")) {
    body.ipn_callback_url = `${appUrl}/api/nowpayments/ipn`;
  }
  try {
    const npRes = await fetch(`${getNowPaymentsBaseUrl()}/payment`, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    const data = await npRes.json().catch(() => null);
    if (!npRes.ok || !data || !data.payment_id || !data.pay_address) {
      res.status(npRes.status >= 400 && npRes.status < 500 ? npRes.status : 502).json({
        error: extractNowPaymentsError(
          data,
          "NOWPayments could not create a deposit invoice right now."
        )
      });
      return;
    }
    const expirationRaw = typeof data.expiration_estimate_date === "string" && data.expiration_estimate_date.trim() ? data.expiration_estimate_date : new Date(Date.now() + 60 * 60 * 1e3).toISOString();
    res.json({
      paymentId: String(data.payment_id),
      paymentStatus: String(data.payment_status || "waiting"),
      payAddress: String(data.pay_address),
      payAmount: Number(data.pay_amount) || 0,
      payCurrency: String(data.pay_currency || payCurrency),
      priceAmount: Number(data.price_amount) || Number(amount.toFixed(2)),
      priceCurrency: "usd",
      orderId,
      expirationEstimateDate: expirationRaw
    });
  } catch {
    res.status(502).json({ error: "Unable to reach NOWPayments API right now." });
  }
});
apiRouter.get("/nowpayments/payment/:paymentId", async (req, res) => {
  const caller = await verifySessionBearerToken(req);
  if (!caller) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const paymentId = String(req.params.paymentId || "").trim();
  if (!/^[0-9]{1,32}$/.test(paymentId)) {
    res.status(400).json({ error: "Invalid payment ID." });
    return;
  }
  const apiKey = getNowPaymentsApiKey();
  if (!apiKey) {
    res.status(503).json({
      configured: false,
      error: "NOWPayments API key is not configured."
    });
    return;
  }
  try {
    const npRes = await fetch(`${getNowPaymentsBaseUrl()}/payment/${paymentId}`, {
      headers: { "x-api-key": apiKey }
    });
    const data = await npRes.json().catch(() => null);
    if (!npRes.ok || !data) {
      res.status(502).json({
        error: extractNowPaymentsError(data, "Unable to check payment status.")
      });
      return;
    }
    const orderId = typeof data.order_id === "string" ? data.order_id : "";
    const isOwner = orderId.startsWith(`${caller.uid}_`);
    const allowAdminHeader = req.headers["x-admin-check"] === "true" && caller.isAdmin;
    if (!isOwner && !allowAdminHeader) {
      res.status(403).json({ error: "You do not have access to this invoice." });
      return;
    }
    const cachedIpn = verifiedIpnCache.get(paymentId);
    const apiStatus = String(data.payment_status || "waiting");
    const paymentStatus = cachedIpn?.paymentStatus || apiStatus;
    res.json({
      paymentId: String(data.payment_id || paymentId),
      paymentStatus,
      payAddress: String(data.pay_address || ""),
      payAmount: Number(data.pay_amount) || 0,
      actuallyPaid: typeof cachedIpn?.actuallyPaid === "number" ? cachedIpn.actuallyPaid : Number(data.actually_paid) || 0,
      payCurrency: String(data.pay_currency || ""),
      priceAmount: Number(data.price_amount) || 0,
      updatedAt: typeof data.updated_at === "string" ? data.updated_at : (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch {
    res.status(502).json({ error: "Unable to reach NOWPayments API right now." });
  }
});
apiRouter.post("/nowpayments/ipn", (req, res) => {
  const ipnSecret = getNowPaymentsIpnSecret();
  if (!ipnSecret) {
    res.status(503).json({ error: "IPN secret not configured." });
    return;
  }
  const sigHeader = req.headers["x-nowpayments-sig"];
  if (typeof sigHeader !== "string" || !/^[0-9a-fA-F]{128}$/.test(sigHeader.trim())) {
    res.status(401).json({ error: "Missing or invalid signature." });
    return;
  }
  const sortedBody = JSON.stringify(sortObjectDeep(req.body ?? {}));
  const computedHex = crypto2.createHmac("sha512", ipnSecret).update(sortedBody).digest("hex");
  const sigBuf = Buffer.from(sigHeader.trim().toLowerCase(), "hex");
  const compBuf = Buffer.from(computedHex.toLowerCase(), "hex");
  if (sigBuf.length !== compBuf.length || !crypto2.timingSafeEqual(sigBuf, compBuf)) {
    res.status(401).json({ error: "Invalid IPN signature." });
    return;
  }
  const paymentId = req.body?.payment_id != null ? String(req.body.payment_id) : "";
  const paymentStatus = typeof req.body?.payment_status === "string" ? req.body.payment_status : "";
  const actuallyPaid = Number(req.body?.actually_paid) || 0;
  if (/^[0-9]{1,32}$/.test(paymentId) && paymentStatus) {
    pruneIpnCache();
    verifiedIpnCache.set(paymentId, {
      paymentStatus,
      actuallyPaid,
      updatedAt: Date.now()
    });
  }
  res.status(200).json({ ok: true });
});
apiRouter.post("/bin/lookup", async (req, res) => {
  const caller = await verifySessionBearerToken(req);
  if (!caller) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const rawBins = Array.isArray(req.body?.bins) ? req.body.bins : [];
  const uniqueBins = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of rawBins) {
    const cleaned = typeof item === "string" ? item.replace(/\D/g, "").slice(0, 8) : "";
    if (/^\d{6,8}$/.test(cleaned) && !seen.has(cleaned)) {
      seen.add(cleaned);
      uniqueBins.push(cleaned);
      if (uniqueBins.length >= 50) break;
    }
  }
  if (uniqueBins.length === 0) {
    res.json({ results: {} });
    return;
  }
  const results = {};
  const concurrency = 5;
  for (let i = 0; i < uniqueBins.length; i += concurrency) {
    const batch = uniqueBins.slice(i, i + concurrency);
    const settled = await Promise.all(batch.map((bin) => lookupSingleBin(bin)));
    for (let j = 0; j < batch.length; j += 1) {
      const info = settled[j];
      if (info) {
        results[batch[j]] = info;
      }
    }
  }
  res.json({ results });
});
var app = express4();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express4.json({ limit: "512kb" }));
var FUNCTION_ENTRY_PATHS = /* @__PURE__ */ new Set([
  "/api/handler.js",
  "/api/handler.js/",
  "/api/handler",
  "/api/handler/",
  "/api/index.js",
  "/api/index.js/",
  "/api/index",
  "/api/index/",
  "/index.js",
  "/"
]);
function sanitizeApiSubpath(raw) {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/^\/+/, "").replace(/[\r\n\\]/g, "").replace(/^api\/+/, "");
  if (cleaned.includes("..")) return null;
  return cleaned;
}
app.use((req, _res, next) => {
  if (typeof req.url === "string") {
    const qIdx = req.url.indexOf("?");
    const pathname = qIdx === -1 ? req.url : req.url.slice(0, qIdx);
    const search = qIdx === -1 ? "" : req.url.slice(qIdx + 1);
    const params = search ? new URLSearchParams(search) : null;
    const rawQueryApiPath = req.query?.__api_path;
    const rawApiPath = params?.get("__api_path") ?? (typeof rawQueryApiPath === "string" ? rawQueryApiPath : void 0);
    if (rawApiPath !== void 0) {
      params?.delete("__api_path");
      const cleaned = sanitizeApiSubpath(rawApiPath);
      if (cleaned !== null) {
        const rest = params ? params.toString() : "";
        req.url = cleaned ? rest ? `/api/${cleaned}?${rest}` : `/api/${cleaned}` : rest ? `/api?${rest}` : "/api";
      }
    } else if (FUNCTION_ENTRY_PATHS.has(pathname)) {
      const routeMatches = req.headers["x-now-route-matches"];
      let matchedSubpath = null;
      if (typeof routeMatches === "string" && routeMatches.trim()) {
        const matchParams = new URLSearchParams(routeMatches);
        const cap = matchParams.get("1");
        if (cap) matchedSubpath = sanitizeApiSubpath(cap);
      }
      if (matchedSubpath) {
        const rest = params ? params.toString() : "";
        req.url = rest ? `/api/${matchedSubpath}?${rest}` : `/api/${matchedSubpath}`;
      } else {
        const rawOrig = req.headers["x-vercel-original-url"] || req.headers["x-forwarded-uri"] || req.headers["x-original-url"] || req.headers["x-invoke-path"];
        if (typeof rawOrig === "string" && (rawOrig === "/api" || rawOrig.startsWith("/api/") || rawOrig.startsWith("/api?")) && !rawOrig.includes("..") && !/[\r\n\\]/.test(rawOrig)) {
          req.url = rawOrig;
        }
      }
    }
  }
  next();
});
app.use("/api", apiRouter);
app.use("/api", (req, res) => {
  const safePath = (req.originalUrl || req.url || "").split("?")[0].slice(0, 120);
  res.status(404).json({
    error: `API endpoint not found (${req.method} ${safePath}).`
  });
});
app.use(apiRouter);
app.use(
  (err, _req, res, _next) => {
    console.error("Unhandled API error:", err);
    const status = typeof err?.status === "number" ? err.status : 500;
    const message = status < 500 && err instanceof Error ? err.message : "Internal server error. Please check server logs.";
    res.status(status).json({ error: message });
  }
);
function handler(req, res) {
  return app(req, res);
}
export {
  apiRouter,
  app,
  handler as default
};
