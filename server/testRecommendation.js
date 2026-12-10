
const { calculateRecommendation } = require("./utils/recommendationEngine");

const product = {
  name: "Rose Glow Lipstick",
  category: "Lips",
  description: "Rose pink lipstick",
  brand: "GlowMatch",
  shadeSkinTones: ["Fair", "Light", "Medium"],
  shadeUndertones: ["Warm", "Neutral"],
};

const matchingProfile = {
  skinType: "Normal",
  skinTone: "Medium",
  undertone: "Warm",
  makeupStyle: "Natural",
  preferredCategories: ["Lips"],
  notes: "",
};

const nonMatchingProfile = {
  skinType: "Normal",
  skinTone: "Deep",
  undertone: "Cool",
  makeupStyle: "Natural",
  preferredCategories: ["Lips"],
  notes: "",
};

console.log("\n--- Matching Customer ---");
console.log(calculateRecommendation(product, matchingProfile));

console.log("\n--- Non-Matching Customer ---");
console.log(calculateRecommendation(product, nonMatchingProfile));
