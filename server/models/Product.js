
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      trim: true,
      lowercase: true,
    },

    sku: {
      type: String,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    category: {
      type: String,
      required: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    image: {
      type: String,
      default: "",
    },

    brand: {
      type: String,
      default: "GlowMatch",
    },

    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    stock: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Lipstick and cosmetic shade information
    shadeName: {
      type: String,
      default: "",
      trim: true,
    },

    shadeHex: {
      type: String,
      default: "#C52F68",
      match: /^#[0-9A-Fa-f]{6}$/,
    },

    // Skin-tone compatibility for product shades
    shadeSkinTones: {
      type: [String],
      default: [],
    },

    // Undertone compatibility for product shades
    shadeUndertones: {
      type: [String],
      default: [],
    },

    finish: {
      type: String,
      enum: ["Matte", "Glossy", "Satin", "Cream", "Metallic", ""],
      default: "",
    },

    coverage: {
      type: String,
      enum: ["Sheer", "Medium", "Full", ""],
      default: "",
    },

    // Virtual try-on configuration
    previewType: {
      type: String,
      enum: [
        "lip-color",
        "foundation",
        "eye-makeup",
        "cheek-color",
        "nail-color",
        "hair-preview",
        "product-visual",
      ],
      default: "product-visual",
    },

    previewEnabled: {
      type: Boolean,
      default: false,
    },

    previewColor: {
      type: String,
      default: "",
    },

    previewFinish: {
      type: String,
      default: "",
    },

    previewIntensity: {
      type: Number,
      default: 0.5,
      min: 0,
      max: 1,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
