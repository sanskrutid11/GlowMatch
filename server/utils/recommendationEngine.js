
const SKIN_TYPE_POINTS = 25;
const SKIN_TONE_POINTS = 20;
const UNDERTONE_POINTS = 20;
const MAKEUP_STYLE_POINTS = 20;
const CATEGORY_POINTS = 15;

// Outfit matching bonus
const MAX_OUTFIT_BONUS = 12;

/* -------------------- NORMALIZATION -------------------- */

function normalize(value) {
  if (typeof value !== "string") return "";

  return value.trim().toLowerCase();
}

function normalizeList(value) {
  if (Array.isArray(value)) {
    return value
      .filter((item) => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function getProfileList(profile, field) {
  return normalizeList(profile?.[field]);
}

function containsMatch(values, target) {
  const normalizedTarget = normalize(target);

  if (!normalizedTarget) return false;

  return normalizeList(values).some(
    (value) => normalize(value) === normalizedTarget
  );
}

/* -------------------- SKIN TONE MATCHING -------------------- */

function matchSkinTone(product, profile) {
  const customerSkinTone = normalize(profile?.skinTone);

  if (!customerSkinTone || customerSkinTone === "not sure") {
    return 0;
  }

  const productSkinTones = normalizeList(product?.shadeSkinTones);

  // Products without shade metadata should not crash
  // or receive a skin-tone matching bonus.
  if (!productSkinTones.length) {
    return 0;
  }

  const compatibleTones = productSkinTones.map(normalize);

  if (compatibleTones.includes(customerSkinTone)) {
    return SKIN_TONE_POINTS;
  }

  const toneGroups = {
    fair: ["fair", "light"],
    light: ["fair", "light", "medium"],
    medium: ["light", "medium", "tan"],
    tan: ["medium", "tan", "deep"],
    deep: ["tan", "deep"],
  };

  const compatibleGroup = toneGroups[customerSkinTone] || [];

  if (
    compatibleTones.some((tone) =>
      compatibleGroup.includes(tone)
    )
  ) {
    return SKIN_TONE_POINTS * 0.5;
  }

  return 0;
}

/* -------------------- UNDERTONE MATCHING -------------------- */

function matchUndertone(product, profile) {
  const customerUndertone = normalize(profile?.undertone);

  if (
    !customerUndertone ||
    customerUndertone === "not sure"
  ) {
    return 0;
  }

  const productUndertones = normalizeList(
    product?.shadeUndertones
  );

  if (!productUndertones.length) {
    return 0;
  }

  if (
    productUndertones.some(
      (undertone) =>
        normalize(undertone) === customerUndertone
    )
  ) {
    return UNDERTONE_POINTS;
  }

  if (
    productUndertones.some(
      (undertone) => normalize(undertone) === "neutral"
    )
  ) {
    return UNDERTONE_POINTS * 0.5;
  }

  return 0;
}

/* -------------------- OUTFIT COLOR MATCHING -------------------- */

function normalizeHexColor(value) {
  if (typeof value !== "string") return null;

  const match = value.trim().match(/^#?([0-9a-fA-F]{6})$/);

  return match ? match[1].toUpperCase() : null;
}

function hexToRgb(value) {
  const hex = normalizeHexColor(value);

  if (!hex) return null;

  return {
    r: parseInt(hex.substring(0, 2), 16),
    g: parseInt(hex.substring(2, 4), 16),
    b: parseInt(hex.substring(4, 6), 16),
  };
}

function colorDistance(color1, color2) {
  const rgb1 = hexToRgb(color1);
  const rgb2 = hexToRgb(color2);

  if (!rgb1 || !rgb2) {
    return Infinity;
  }

  return Math.sqrt(
    Math.pow(rgb1.r - rgb2.r, 2) +
      Math.pow(rgb1.g - rgb2.g, 2) +
      Math.pow(rgb1.b - rgb2.b, 2)
  );
}

function matchOutfitColors(product, profile) {
  const outfitColors = normalizeList(
    profile?.outfitAnalysis?.dominantColors
  );

  const productColor = normalizeHexColor(product?.shadeHex);

  if (!outfitColors.length || !productColor) {
    return 0;
  }

  const distances = outfitColors
    .map((color) => colorDistance(productColor, color))
    .filter(Number.isFinite);

  if (!distances.length) {
    return 0;
  }

  const closestDistance = Math.min(...distances);

  // Closest outfit/product colour receives the largest bonus.
  if (closestDistance <= 60) return MAX_OUTFIT_BONUS;
  if (closestDistance <= 100) return 9;
  if (closestDistance <= 150) return 6;
  if (closestDistance <= 220) return 3;

  return 0;
}

/* -------------------- TEXT SIMILARITY -------------------- */

function tokenize(text) {
  if (typeof text !== "string") return [];

  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function cosineSimilarity(text1, text2) {
  const tokens1 = tokenize(text1);
  const tokens2 = tokenize(text2);

  if (!tokens1.length || !tokens2.length) {
    return 0;
  }

  const frequency1 = {};
  const frequency2 = {};

  tokens1.forEach((token) => {
    frequency1[token] = (frequency1[token] || 0) + 1;
  });

  tokens2.forEach((token) => {
    frequency2[token] = (frequency2[token] || 0) + 1;
  });

  const allTokens = new Set([
    ...Object.keys(frequency1),
    ...Object.keys(frequency2),
  ]);

  let dotProduct = 0;
  let magnitude1 = 0;
  let magnitude2 = 0;

  allTokens.forEach((token) => {
    const value1 = frequency1[token] || 0;
    const value2 = frequency2[token] || 0;

    dotProduct += value1 * value2;
    magnitude1 += value1 * value1;
    magnitude2 += value2 * value2;
  });

  if (!magnitude1 || !magnitude2) {
    return 0;
  }

  return dotProduct /
    (Math.sqrt(magnitude1) * Math.sqrt(magnitude2));
}

/* -------------------- CUSTOMER PREFERENCES -------------------- */

function buildCustomerPreferences(profile) {
  if (!profile) return "";

  const preferences = [
    profile.skinType,
    profile.skinTone,
    profile.undertone,
    profile.makeupStyle,
    profile.notes,
    ...getProfileList(profile, "preferredCategories"),
  ];

  return preferences
    .filter(
      (value) =>
        typeof value === "string" &&
        value.trim() &&
        normalize(value) !== "not sure"
    )
    .join(" ");
}

/* -------------------- RECOMMENDATION ENGINE -------------------- */

function calculateRecommendation(product, profile) {
  if (!product || !profile) {
    return {
      score: 0,
      reasons: [],
    };
  }

  let ruleScore = 0;
  const reasons = [];

  /* Skin type */

  if (
    profile.skinType &&
    normalize(profile.skinType) !== "not sure"
  ) {
    const description = normalize(product.description);
    const category = normalize(product.category);

    if (
      description.includes(normalize(profile.skinType)) ||
      category.includes(normalize(profile.skinType))
    ) {
      ruleScore += SKIN_TYPE_POINTS;

      reasons.push(
        `Suitable for ${profile.skinType.toLowerCase()} skin`
      );
    }
  }

  /* Skin tone */

  const skinToneScore = matchSkinTone(product, profile);

  ruleScore += skinToneScore;

  if (skinToneScore > 0) {
    reasons.push(
      `Matches your ${profile.skinTone.toLowerCase()} skin tone`
    );
  }

  /* Undertone */

  const undertoneScore = matchUndertone(product, profile);

  ruleScore += undertoneScore;

  if (undertoneScore > 0) {
    reasons.push(
      `Complements your ${profile.undertone.toLowerCase()} undertone`
    );
  }

  /* Makeup style */

  if (
    profile.makeupStyle &&
    normalize(profile.makeupStyle) !== "not sure"
  ) {
    const style = normalize(profile.makeupStyle);

    const productText = normalize(
      `${product.name || ""} ${product.description || ""}`
    );

    if (productText.includes(style)) {
      ruleScore += MAKEUP_STYLE_POINTS;

      reasons.push(
        `Matches your ${profile.makeupStyle.toLowerCase()} makeup style`
      );
    }
  }

  /* Preferred category */

  const preferredCategories = getProfileList(
    profile,
    "preferredCategories"
  );

  if (
    preferredCategories.some(
      (category) =>
        normalize(category) === normalize(product.category)
    )
  ) {
    ruleScore += CATEGORY_POINTS;

    reasons.push(
      `From your preferred ${product.category} category`
    );
  }

  /* Outfit colour matching */

  const outfitBonus = matchOutfitColors(product, profile);

  if (outfitBonus > 0) {
    ruleScore += outfitBonus;

    reasons.push("Matches your outfit colours");
  }

  /* Text similarity */

  const customerPreferences = buildCustomerPreferences(profile);

  const productText = [
    product.name,
    product.description,
    product.category,
    product.shadeName,
  ]
    .filter(Boolean)
    .join(" ");

  const similarity = cosineSimilarity(
    customerPreferences,
    productText
  );

  /* Final score */

  const score = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        ruleScore * 0.8 +
          similarity * 100 * 0.2
      )
    )
  );

  if (!reasons.length) {
    reasons.push("Recommended based on your beauty profile");
  }

  return {
    score,
    reasons,
  };
}

/* -------------------- EXPORTS -------------------- */

module.exports = {
  calculateRecommendation,
  cosineSimilarity,
  buildCustomerPreferences,
  matchSkinTone,
  matchUndertone,
  matchOutfitColors,
};
