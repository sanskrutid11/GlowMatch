
const express = require("express");
const mongoose = require("mongoose");
const Coupon = require("../models/Coupon");
const { requireAdmin } = require("../middleware/adminAuth");

const router = express.Router();

// Validate coupon input
function validateCouponInput(body) {
  const {
    code,
    discountType,
    discountValue,
    expiresAt,
  } = body;

  if (
    !code ||
    !/^[A-Z0-9_-]{3,30}$/i.test(code.trim())
  ) {
    return "Enter a valid coupon code (3–30 letters, numbers, _ or -).";
  }

  if (!["percentage", "fixed"].includes(discountType)) {
    return "Invalid discount type.";
  }

  if (
    !Number.isFinite(Number(discountValue)) ||
    Number(discountValue) <= 0
  ) {
    return "Discount value must be greater than zero.";
  }

  if (
    discountType === "percentage" &&
    Number(discountValue) > 100
  ) {
    return "Percentage discount cannot exceed 100.";
  }

  if (!expiresAt || !Number.isFinite(Date.parse(expiresAt))) {
    return "A valid expiry date is required.";
  }

  if (Date.parse(expiresAt) <= Date.now()) {
    return "Expiry date must be in the future.";
  }

  return null;
}

// Admin: Get all coupons
router.get("/", requireAdmin, async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    return res.json(coupons);
  } catch (error) {
    return res.status(500).json({
      message: "Could not retrieve coupons.",
    });
  }
});

// Admin: Create coupon
router.post("/", requireAdmin, async (req, res) => {
  try {
    const errorMessage = validateCouponInput(req.body);

    if (errorMessage) {
      return res.status(400).json({ message: errorMessage });
    }

    const coupon = await Coupon.create({
      ...req.body,
      code: req.body.code.trim().toUpperCase(),
      discountValue: Number(req.body.discountValue),
      minOrderAmount: Number(req.body.minOrderAmount || 0),
      maxDiscount:
        req.body.maxDiscount === "" ||
        req.body.maxDiscount == null
          ? null
          : Number(req.body.maxDiscount),
      usageLimit:
        req.body.usageLimit === "" ||
        req.body.usageLimit == null
          ? null
          : Number(req.body.usageLimit),
    });

    return res.status(201).json({
      message: "Coupon created successfully.",
      coupon,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This coupon code already exists.",
      });
    }

    return res.status(500).json({
      message: "Could not create coupon.",
    });
  }
});

// Customer: Validate coupon
router.post("/validate", async (req, res) => {
  try {
    const code =
      typeof req.body.code === "string"
        ? req.body.code.trim().toUpperCase()
        : "";

    const orderAmount = Number(req.body.orderAmount);

    if (!code || !Number.isFinite(orderAmount) || orderAmount <= 0) {
      return res.status(400).json({
        message: "Enter a valid coupon code and order amount.",
      });
    }

    const coupon = await Coupon.findOne({ code, isActive: true });

    if (!coupon) {
      return res.status(404).json({
        message: "Invalid or inactive coupon.",
      });
    }

    const now = new Date();

    if (now < coupon.startsAt || now > coupon.expiresAt) {
      return res.status(400).json({
        message: "This coupon is not currently valid.",
      });
    }

    if (
      coupon.usageLimit !== null &&
      coupon.usedCount >= coupon.usageLimit
    ) {
      return res.status(400).json({
        message: "This coupon has reached its usage limit.",
      });
    }

    if (orderAmount < coupon.minOrderAmount) {
      return res.status(400).json({
        message: `Minimum order amount is ₹${coupon.minOrderAmount}.`,
      });
    }

    let discount =
      coupon.discountType === "percentage"
        ? (orderAmount * coupon.discountValue) / 100
        : coupon.discountValue;

    if (coupon.maxDiscount !== null) {
      discount = Math.min(discount, coupon.maxDiscount);
    }

    discount = Math.min(discount, orderAmount);
    discount = Math.round(discount * 100) / 100;

    return res.json({
      message: "Coupon applied successfully.",
      couponCode: coupon.code,
      discount,
      finalAmount: Math.round((orderAmount - discount) * 100) / 100,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Could not validate coupon.",
    });
  }
});

// Admin: Update coupon
router.patch("/:id", requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid coupon ID." });
    }

    const coupon = await Coupon.findById(req.params.id);

    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found." });
    }

    const allowedFields = [
      "description",
      "discountType",
      "discountValue",
      "minOrderAmount",
      "maxDiscount",
      "usageLimit",
      "startsAt",
      "expiresAt",
      "isActive",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.discountType !== undefined) {
      if (!["percentage", "fixed"].includes(updates.discountType)) {
        return res.status(400).json({ message: "Invalid discount type." });
      }
    }

    if (updates.discountValue !== undefined) {
      updates.discountValue = Number(updates.discountValue);

      if (
        !Number.isFinite(updates.discountValue) ||
        updates.discountValue <= 0 ||
        (updates.discountType === "percentage" &&
          updates.discountValue > 100) ||
        (updates.discountType === undefined &&
          coupon.discountType === "percentage" &&
          updates.discountValue > 100)
      ) {
        return res.status(400).json({ message: "Invalid discount value." });
      }
    }

    Object.assign(coupon, updates);
    await coupon.save();

    return res.json({
      message: "Coupon updated successfully.",
      coupon,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Could not update coupon.",
    });
  }
});

// Admin: Delete coupon
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid coupon ID." });
    }

    const coupon = await Coupon.findByIdAndDelete(req.params.id);

    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found." });
    }

    return res.json({ message: "Coupon deleted successfully." });
  } catch (error) {
    return res.status(500).json({
      message: "Could not delete coupon.",
    });
  }
});

module.exports = router;
