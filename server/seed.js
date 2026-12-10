
require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");

const catalogue = {
  Face: [
    "Radiant Glow Foundation",
    "Velvet Matte Foundation",
    "Hydrating Face Primer",
    "Soft Focus Concealer",
    "Luminous Face Powder",
    "Silky Setting Powder",
    "Cream Contour Stick",
    "Radiance Illuminator",
    "Blurring Makeup Base",
    "Natural Finish BB Cream",
  ],
  Eyes: [
    "Velvet Kajal Pencil",
    "Precision Liquid Eyeliner",
    "Volume Boost Mascara",
    "Lengthening Mascara",
    "Everyday Nude Eyeshadow Palette",
    "Rose Gold Eyeshadow Palette",
    "Brow Defining Pencil",
    "Clear Brow Gel",
    "Shimmer Eyeshadow Stick",
    "Waterproof Eye Pencil",
  ],
  Lips: [
    "Rose Glow Lipstick",
    "Velvet Matte Lipstick",
    "Peach Nude Lipstick",
    "Berry Bloom Lipstick",
    "Hydrating Lip Gloss",
    "Rosewood Lip Liner",
    "Plumping Lip Oil",
    "Tinted Lip Balm",
    "Liquid Matte Lip Color",
    "Cherry Shine Lip Gloss",
  ],
  Skincare: [
    "Vitamin C Brightening Serum",
    "Hyaluronic Hydration Serum",
    "Gentle Daily Cleanser",
    "Foaming Face Wash",
    "Barrier Repair Moisturizer",
    "Overnight Renewal Cream",
    "Niacinamide Balancing Serum",
    "Gentle Exfoliating Toner",
    "Calming Aloe Gel",
    "Radiance Facial Oil",
  ],
  Cheeks: [
    "Peach Blush Compact",
    "Rose Petal Powder Blush",
    "Coral Cream Blush",
    "Berry Cheek Tint",
    "Golden Hour Highlighter",
    "Champagne Glow Highlighter",
    "Soft Sculpt Bronzer",
    "Warm Sand Bronzer",
    "Dewy Liquid Blush",
    "Pink Glow Blush Stick",
  ],
  Nails: [
    "Classic Ruby Nail Polish",
    "Blush Pink Nail Lacquer",
    "Nude Beige Nail Polish",
    "Midnight Plum Nail Polish",
    "Glossy Top Coat",
    "Strengthening Base Coat",
    "Quick Dry Nail Polish",
    "Rose Gold Nail Polish",
    "Nail Growth Treatment",
    "Gentle Nail Polish Remover",
  ],
  Fragrance: [
    "Rose Bloom Eau de Parfum",
    "Vanilla Dreams Perfume",
    "Citrus Breeze Eau de Toilette",
    "Midnight Jasmine Fragrance",
    "Soft Musk Perfume",
    "Floral Mist Body Spray",
    "Amber Woods Fragrance",
    "Fresh Petals Perfume",
    "Ocean Whisper Fragrance",
    "Sweet Peony Eau de Parfum",
  ],
  Tools: [
    "Soft Blending Brush Set",
    "Precision Foundation Brush",
    "Beauty Blender Sponge",
    "Rose Quartz Gua Sha",
    "Stainless Steel Facial Roller",
    "Professional Eyelash Curler",
    "Angled Brow Brush",
    "Travel Makeup Brush Kit",
    "Reusable Makeup Remover Pads",
    "Compact Makeup Mirror",
  ],
  Haircare: [
    "Nourishing Hair Shampoo",
    "Repairing Hair Conditioner",
    "Argan Hair Serum",
    "Leave-In Conditioning Cream",
    "Frizz Control Hair Mask",
    "Volumizing Hair Mousse",
    "Heat Protection Spray",
    "Scalp Care Shampoo",
    "Curl Defining Cream",
    "Nourishing Hair Oil",
  ],
  "Bath & Body": [
    "Shea Butter Body Lotion",
    "Rose Petal Body Wash",
    "Vanilla Body Butter",
    "Gentle Exfoliating Body Scrub",
    "Hydrating Hand Cream",
    "Silky Body Mist",
    "Nourishing Body Oil",
    "Moisturizing Bath Bar",
    "Refreshing Shower Gel",
    "Softening Foot Cream",
  ],
};

const imageUrls = [
  "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80",
  "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=600&q=80",
];

async function seedProducts() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from server/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");

    let added = 0;
    let skipped = 0;

    for (const [category, names] of Object.entries(catalogue)) {
      for (let i = 0; i < names.length; i++) {
        const name = names[i];

        // Avoid inserting a duplicate product name.
        const slug = name
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

const sku = `GM-SEED-${slug}`;

const existing = await Product.findOne({
  $or: [{ name }, { slug }],
});

if (existing) {
  skipped++;
  continue;
}

        await Product.create({
  name,
  slug,
  sku,
  description: `${name} from GlowMatch. Add a touch of beauty to your everyday routine.`,
  category,
  price: 199 + i * 50,
  image: imageUrls[i % imageUrls.length],
  brand: "GlowMatch",
  rating: 4.2 + (i % 8) / 10,
  stock: 20 + i * 5,
});

        added++;
      }

      console.log(`Processed category: ${category}`);
    }

    console.log(`\nCatalogue seed completed.`);
    console.log(`Products added: ${added}`);
    console.log(`Products skipped (already existed): ${skipped}`);
    console.log("Existing products and orders were not deleted.");
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedProducts();
