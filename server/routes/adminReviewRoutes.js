const express = require("express");
const mongoose = require("mongoose");
const Review = require("../models/Review");
const { requireAdmin } = require("../middleware/adminAuth");

const router = express.Router();

// Get all reviews for admin
router.get("/", requireAdmin, async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("customer", "name email")
      .populate("product", "name image")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    console.error("Admin reviews error:", error.message);
    res.status(500).json({ message: "Could not retrieve reviews." });
  }
});

// Approve or reject a review
router.patch("/:id/status", requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid review ID." });
    }

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be Approved or Rejected.",
      });
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!review) {
      return res.status(404).json({ message: "Review not found." });
    }

    res.json({
      message: `Review ${status.toLowerCase()} successfully.`,
      review,
    });
  } catch (error) {
    console.error("Review status error:", error.message);
    res.status(500).json({ message: "Could not update review status." });
  }
});

module.exports = router;