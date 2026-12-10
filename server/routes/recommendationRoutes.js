
const express = require("express");
const router = express.Router();

const BeautyProfile = require("../models/BeautyProfile");
const Product = require("../models/Product");
const { requireCustomer } = require("../middleware/customerAuth");
const {
  calculateRecommendation,
} = require("../utils/recommendationEngine");

const KIT_CATEGORIES = ["Face", "Eyes", "Lips", "Cheeks"];

router.get("/", requireCustomer, async (req, res) => {
  try {
    const profile = await BeautyProfile.findOne({
      customer: req.customerId,
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Please complete your Beauty Profile first.",
      });
    }

    const products = await Product.find({
      stock: { $gt: 0 },
    }).lean();

    const recommendations = products
      .map((product) => {
        const result = calculateRecommendation(product, profile);

        return {
          product: {
            _id: product._id,
            name: product.name,
            category: product.category,
            price: product.price,
            image: product.image,
            brand: product.brand,
            rating: product.rating,
            stock: product.stock,
          },
          score: result.score,
          reasons: result.reasons,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    return res.json({
      success: true,
      recommendations,
      message:
        recommendations.length > 0
          ? "Personalized recommendations are ready!"
          : "No in-stock products are currently available.",
    });
  } catch (error) {
    console.error("Personal recommendations error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load personalized recommendations.",
    });
  }
});

router.get("/kit", requireCustomer, async (req, res) => {
  try {
    const profile = await BeautyProfile.findOne({
      customer: req.customerId,
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Please complete your Beauty Profile first.",
      });
    }

    const budget = Number(profile.budget);

    if (!Number.isFinite(budget) || budget <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid budget in your Beauty Profile.",
      });
    }

    const products = await Product.find({
      stock: { $gt: 0 },
      price: { $gt: 0, $lte: budget },
      category: { $in: KIT_CATEGORIES },
    }).lean();

    const candidates = products
      .map((product) => {
        const recommendation = calculateRecommendation(product, profile);

        return {
          product,
          score: recommendation.score,
          reasons: recommendation.reasons,
        };
      })
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.product.price - b.product.price;
      });

    const selected = [];
    const selectedCategories = new Set();
    let total = 0;

    // Select at most one product per category, within the total budget.
    for (const candidate of candidates) {
      const category = candidate.product.category;
      const price = Number(candidate.product.price);

      if (selectedCategories.has(category)) continue;
      if (total + price > budget) continue;

      selected.push(candidate);
      selectedCategories.add(category);
      total += price;
    }

    const items = selected.map(({ product, score, reasons }) => ({
      product: {
        _id: product._id,
        name: product.name,
        category: product.category,
        price: product.price,
        image: product.image,
        brand: product.brand,
        rating: product.rating,
        stock: product.stock,
      },
      score,
      reasons,
    }));

    const missingCategories = KIT_CATEGORIES.filter(
      (category) => !selectedCategories.has(category)
    );

    return res.json({
      success: true,
      budget,
      total: Number(total.toFixed(2)),
      remainingBudget: Number((budget - total).toFixed(2)),
      itemCount: items.length,
      items,
      missingCategories,
      message:
        items.length > 0
          ? "Your personalized makeup kit is ready!"
          : "No suitable in-stock products were found within your budget.",
    });
  } catch (error) {
    console.error("Makeup kit error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate your makeup kit.",
    });
  }
});

module.exports = router;
