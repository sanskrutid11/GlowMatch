
const express = require("express");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const { requireCustomer } = require("../middleware/customerAuth");

const router = express.Router();

// Get orders belonging to the logged-in customer.
router.get("/my-orders", requireCustomer, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.customerId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid customer session.",
      });
    }

    const orders = await Order.find({
      customerId: req.customerId,
    })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("Could not retrieve customer orders:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve your orders.",
    });
  }
});

module.exports = router;
