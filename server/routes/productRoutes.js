
const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const { requireAdmin } = require("../middleware/adminAuth");
const router = express.Router();

function validateProduct(body) {
  const name =
    typeof body.name === "string" ? body.name.trim() : "";
  const category =
    typeof body.category === "string"
      ? body.category.trim()
      : "";
  const price = Number(body.price);
  const rating =
    body.rating === undefined || body.rating === ""
      ? 0
      : Number(body.rating);
  const stock =
    body.stock === undefined || body.stock === ""
      ? 0
      : Number(body.stock);

  if (!name) return "Product name is required.";
  if (!category) return "Product category is required.";
  if (!Number.isFinite(price) || price < 0)
    return "Price must be a non-negative number.";
  if (!Number.isFinite(rating) || rating < 0 || rating > 5)
    return "Rating must be between 0 and 5.";
  if (!Number.isSafeInteger(stock) || stock < 0)
    return "Stock must be a non-negative whole number.";

  return null;
}

router.get("/", async (_req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({
      message: "Could not retrieve products.",
    });
  }
});

router.get("/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: "Invalid product ID.",
    });
  }

  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({
      message: "Could not retrieve product.",
    });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  const validationError = validateProduct(req.body);

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  try {
    const product = await Product.create({
      name: req.body.name.trim(),
      description: req.body.description || "",
      category: req.body.category.trim(),
      price: Number(req.body.price),
      image: req.body.image || "",
      brand: req.body.brand || "",
      rating:
        req.body.rating === undefined || req.body.rating === ""
          ? 0
          : Number(req.body.rating),
      stock:
        req.body.stock === undefined || req.body.stock === ""
          ? 0
          : Number(req.body.stock),
    });

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({
      message: "Could not create product.",
    });
  }
});

router.put("/:id", requireAdmin, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: "Invalid product ID.",
    });
  }

  const validationError = validateProduct(req.body);

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      {
        name: req.body.name.trim(),
        description: req.body.description || "",
        category: req.body.category.trim(),
        price: Number(req.body.price),
        image: req.body.image || "",
        brand: req.body.brand || "",
        rating:
          req.body.rating === undefined || req.body.rating === ""
            ? 0
            : Number(req.body.rating),
        stock:
          req.body.stock === undefined || req.body.stock === ""
            ? 0
            : Number(req.body.stock),
      },
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({
      message: "Could not update product.",
    });
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: "Invalid product ID.",
    });
  }

  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.json({ message: "Product deleted successfully." });
  } catch (error) {
    res.status(500).json({
      message: "Could not delete product.",
    });
  }
});

module.exports = router;
