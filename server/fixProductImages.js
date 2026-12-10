
const mongoose = require("mongoose");
require("dotenv").config();

const Product = require("./models/Product");

const imageGroups = {
  face: [
    "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80",
  ],
  eyes: [
    "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80",
  ],
  lips: [
    "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80",
  ],
  skincare: [
    "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80",
  ],
  cheeks: [
    "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80",
  ],
  nails: [
    "https://images.unsplash.com/photo-1631730359585-38a4935cbec4?auto=format&fit=crop&w=600&q=80",
  ],
  fragrance: [
    "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80",
  ],
  tools: [
    "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80",
  ],
  haircare: [
    "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80",
  ],
  body: [
    "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80",
  ],
};

function hash(value) {
  let result = 0;
  for (const character of value) {
    result = (result * 31 + character.charCodeAt(0)) >>> 0;
  }
  return result;
}

function getGroup(product) {
  const text = `${product.category || ""} ${product.name || ""}`.toLowerCase();

  if (/perfume|fragrance|eau de parfum/.test(text)) return "fragrance";
  if (/nail|lacquer|manicure/.test(text)) return "nails";
  if (/brush|gua sha|sponge|beauty tool/.test(text)) return "tools";
  if (/shampoo|conditioner|hair|keratin/.test(text)) return "haircare";
  if (/body butter|body lotion|body wash|bath/.test(text)) return "body";
  if (/lipstick|lip gloss|lip oil|lip balm|lip nectar/.test(text)) return "lips";
  if (/mascara|eyeliner|eyeshadow|eye palette|brow/.test(text)) return "eyes";
  if (/blush|bronzer|cheek|highlighter/.test(text)) return "cheeks";
  if (/foundation|concealer|face powder/.test(text)) return "face";
  return "skincare";
}

async function main() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from server/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);

  try {
    const products = await Product.find();

    for (const product of products) {
      const group = getGroup(product);
      const options = imageGroups[group];
      const index = hash(String(product._id)) % options.length;
      const image = options[index];

      await Product.updateOne(
        { _id: product._id },
        { $set: { image } }
      );

      console.log(`Mapped ${product.name} to ${group}`);
    }

    console.log(`Updated ${products.length} product image fields.`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Image update failed:", error);
  process.exitCode = 1;
});
