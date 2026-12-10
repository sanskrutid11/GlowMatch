const express = require("express");
const mongoose = require("mongoose");

const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { requireCustomer } = require("../middleware/customerAuth");

const router = express.Router();

// GET approved reviews for a product
router.get("/product/:productId", async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const reviews = await Review.find({
      product: productId,
      status: "Approved",
    })
      .populate("customer", "name")
      .sort({ createdAt: -1 });

    const averageRating =
      reviews.length > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) /
          reviews.length
        : 0;

    return res.json({
      reviews,
      averageRating: Number(averageRating.toFixed(1)),
      totalReviews: reviews.length,
    });
  } catch (error) {
    console.error("Could not retrieve reviews:", error.message);
    return res.status(500).json({
      message: "Could not retrieve product reviews.",
    });
  }
});

// POST a review for a product in the customer's delivered order
router.post("/", requireCustomer, async (req, res) => {
  try {
    const { productId, orderId, rating, title, comment } = req.body || {};

    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !mongoose.Types.ObjectId.isValid(orderId)
    ) {
      return res.status(400).json({
        message: "Valid product and order IDs are required.",
      });
    }

    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        message: "Rating must be a whole number between 1 and 5.",
      });
    }

    if (
      typeof comment !== "string" ||
      comment.trim().length < 5 ||
comment.trim().length > 1000
    ) {
      return res.status(400).json({
        message: "Please enter a review between 1 and 1000 characters.",
      });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" || title.trim().length > 100)
    ) {
      return res.status(400).json({
        message: "Review title must be 100 characters or fewer.",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    // Verify this order belongs to the logged-in customer.
    const order = await Order.findOne({
      _id: orderId,
      customerId: req.customerId,
      status: "Delivered",
      "items.productId": productId,
    });

    if (!order) {
      return res.status(403).json({
        message:
          "You can review this product only after it has been delivered in your order.",
      });
    }

    const existingReview = await Review.findOne({
      customer: req.customerId,
      product: productId,
      order: orderId,
    });

    if (existingReview) {
      return res.status(409).json({
        message: "You have already reviewed this product for this order.",
      });
    }

    const review = await Review.create({
      product: productId,
      customer: req.customerId,
      order: orderId,
      rating: numericRating,
      title: title ? title.trim() : "",
      comment: comment.trim(),
      status: "Pending",
    });

    return res.status(201).json({
      message: "Review submitted successfully. It is awaiting approval.",
      review,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already reviewed this product for this order.",
      });
    }

    console.error("Could not submit review:", error.message);

    return res.status(500).json({
      message: "Could not submit your review. Please try again.",
    });
  }
});

module.exports = router;