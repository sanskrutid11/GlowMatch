
const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");

const Coupon = require("../models/Coupon");
const Order = require("../models/Order");
const Product = require("../models/Product");

const { requireAdmin } = require("../middleware/adminAuth");
const { requireCustomer } = require("../middleware/customerAuth");

const router = express.Router();

// Allow guest checkout, but identify customers who are logged in.
function optionalCustomer(req, res, next) {
  if (!req.headers.authorization) {
    return next();
  }

  return requireCustomer(req, res, next);
}

const allowedStatuses = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const requiredCustomerFields = [
  "name",
  "email",
  "phone",
  "address",
  "city",
  "state",
  "postalCode",
];

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function isTransactionUnavailable(error) {
  const message = String(error?.message || "");

  return (
    /Transaction numbers are only allowed on a replica set member or mongos/i.test(
      message
    ) ||
    /transactions are not supported by the current topology/i.test(
      message
    ) ||
    /replica set.*transaction|transaction.*replica set/i.test(
      message
    )
  );
}

function sendApiError(res, error, fallbackMessage) {
  if (isTransactionUnavailable(error)) {
    return res.status(503).json({
      message:
        "Secure order processing requires MongoDB transactions. " +
        "Configure MongoDB as a replica set or use a supported MongoDB Atlas deployment.",
    });
  }

  if (error.statusCode) {
    return res.status(error.statusCode).json({
      message: error.message,
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      message: "The supplied order data is invalid.",
    });
  }

  console.error("Order API error:", error.message);

  return res.status(500).json({
    message: fallbackMessage,
  });
}

// GET all orders for the admin dashboard.
router.get("/", requireAdmin, async (_req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(500);

    return res.json(orders);
  } catch (error) {
    console.error("Could not retrieve orders:", error.message);

    return res.status(500).json({
      message: "Could not retrieve orders.",
    });
  }
});

// GET orders belonging to the logged-in customer.
router.get("/my-orders", requireCustomer, async (req, res) => {
  try {
    const orders = await Order.find({
      customerId: req.customerId,
    }).sort({ createdAt: -1 });

    return res.json(orders);
  } catch (error) {
    console.error("Could not retrieve customer orders:", error.message);

    return res.status(500).json({
      message: "Could not retrieve your orders.",
    });
  }
});

// PATCH an order's status.
// Cancellation and stock restoration happen in one transaction.
router.patch("/:id/status", requireAdmin, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: "Invalid order ID.",
    });
  }

  const { status } = req.body || {};

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      message: "Invalid order status.",
    });
  }

  let session;

  try {
    session = await mongoose.startSession();

    let updatedOrder = null;
    let alreadyCancelled = false;

    await session.withTransaction(async () => {
      const order = await Order.findById(req.params.id).session(
        session
      );

      if (!order) {
        throw httpError(404, "Order not found.");
      }

      // Repeated requests must never restore stock twice.
      if (order.status === "Cancelled") {
        if (status === "Cancelled") {
          updatedOrder = order;
          alreadyCancelled = true;
          return;
        }

        throw httpError(
          409,
          "A cancelled order cannot be changed."
        );
      }

      // Repeating the current status is safe.
      if (order.status === status) {
        updatedOrder = order;
        return;
      }

      if (
        status === "Cancelled" &&
        ["Shipped", "Delivered"].includes(order.status)
      ) {
        throw httpError(
          409,
          "Only pending or processing orders can be cancelled."
        );
      }

      if (status === "Cancelled") {
        for (const item of order.items) {
          // If a product was deleted, there is no remaining
          // inventory record to restore. The order can still
          // be cancelled.
          await Product.updateOne(
            { _id: item.productId },
            { $inc: { stock: item.quantity } },
            { session }
          );
        }
      }

      order.status = status;

      // Record when the order is shipped or delivered.
      if (status === "Shipped" && !order.shippedAt) {
        order.shippedAt = new Date();
      }

      if (status === "Delivered" && !order.deliveredAt) {
        order.deliveredAt = new Date();
      }

      await order.save({ session });

      updatedOrder = order;
    });

    return res.json({
      message: alreadyCancelled
        ? "Order was already cancelled."
        : "Order status updated.",
      order: updatedOrder,
    });
  } catch (error) {
    return sendApiError(
      res,
      error,
      "Could not update order status."
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// PATCH shipping details for an order (admin only).
router.patch("/:id/shipping", requireAdmin, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: "Invalid order ID.",
    });
  }

  const body = req.body || {};

  const courierName =
    typeof body.courierName === "string"
      ? body.courierName.trim()
      : "";

  const trackingNumber =
    typeof body.trackingNumber === "string"
      ? body.trackingNumber.trim()
      : "";

  const trackingUrl =
    typeof body.trackingUrl === "string"
      ? body.trackingUrl.trim()
      : "";

  let estimatedDeliveryDate = null;

  if (body.estimatedDeliveryDate) {
    estimatedDeliveryDate = new Date(body.estimatedDeliveryDate);

    if (Number.isNaN(estimatedDeliveryDate.getTime())) {
      return res.status(400).json({
        message: "Please provide a valid estimated delivery date.",
      });
    }
  }

  if (
    courierName.length > 100 ||
    trackingNumber.length > 100 ||
    trackingUrl.length > 500
  ) {
    return res.status(400).json({
      message: "Shipping details exceed the allowed length.",
    });
  }

  if (trackingUrl) {
    try {
      const parsedUrl = new URL(trackingUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Invalid protocol");
      }
    } catch {
      return res.status(400).json({
        message: "Please provide a valid tracking URL.",
      });
    }
  }

  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    if (order.status === "Cancelled") {
      return res.status(409).json({
        message:
          "Shipping details cannot be updated for a cancelled order.",
      });
    }

    order.courierName = courierName;
    order.trackingNumber = trackingNumber;
    order.trackingUrl = trackingUrl;
    order.estimatedDeliveryDate = estimatedDeliveryDate;

    if (order.status === "Shipped" && !order.shippedAt) {
      order.shippedAt = new Date();
    }

    if (order.status === "Delivered" && !order.deliveredAt) {
      order.deliveredAt = new Date();
    }

    await order.save();

    return res.json({
      message: "Shipping details updated successfully.",
      order,
    });
  } catch (error) {
    console.error(
      "Could not update shipping details:",
      error.message
    );

    return sendApiError(
      res,
      error,
      "Could not update shipping details."
    );
  }
});

// POST a checkout order.
// Database prices are authoritative; client prices are ignored.
router.post("/", optionalCustomer, async (req, res) => {
  const body = req.body || {};
  const paymentMethod = body.paymentMethod || "cod";

  const paymentOutcome = body.paymentOutcome || "success";

  const allowedPaymentMethods = [
    "simulated_upi",
    "simulated_card",
    "cod",
  ];

  if (!allowedPaymentMethods.includes(paymentMethod)) {
    return res.status(400).json({
      message: "Invalid payment method.",
    });
  }

  if (
    !["success", "failure", "cancelled"].includes(paymentOutcome)
  ) {
    return res.status(400).json({
      message: "Invalid simulated payment result.",
    });
  }

  // COD does not require an online payment simulation.
  if (
    paymentMethod === "cod" &&
    paymentOutcome !== "success"
  ) {
    return res.status(400).json({
      message: "Cash on Delivery does not require online payment.",
    });
  }

  // A failed or cancelled online payment must not create an order
  // or deduct product stock.
  if (
    paymentMethod !== "cod" &&
    paymentOutcome !== "success"
  ) {
    return res.status(402).json({
      message:
        paymentOutcome === "cancelled"
          ? "Payment was cancelled. Your order was not placed."
          : "Simulated payment failed. Your order was not placed.",
    });
  }

  const customer = body.customer;
  const items = body.items;

  const couponCode =
    typeof body.couponCode === "string"
      ? body.couponCode.trim().toUpperCase()
      : "";

  if (
    !customer ||
    typeof customer !== "object" ||
    Array.isArray(customer) ||
    requiredCustomerFields.some(
      (field) =>
        typeof customer[field] !== "string" ||
        !customer[field].trim()
    )
  ) {
    return res.status(400).json({
      message: "Please provide all required customer details.",
    });
  }

  const customerEmail = customer.email.trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    return res.status(400).json({
      message: "Please provide a valid email address.",
    });
  }

  if (
    !Array.isArray(items) ||
    items.length === 0 ||
    items.length > 100
  ) {
    return res.status(400).json({
      message:
        "Your order must contain between 1 and 100 product entries.",
    });
  }

  // Validate product IDs and quantities. Combine duplicate IDs
  // so a product is deducted only once per checkout transaction.
  const quantities = new Map();

  for (const item of items) {
    const productId = String(item?.productId || "");
    const quantity = Number(item?.quantity);

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        message: "An order contains an invalid product.",
      });
    }

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        message: "Product quantities must be positive whole numbers.",
      });
    }

    const combined = (quantities.get(productId) || 0) + quantity;

    if (!Number.isSafeInteger(combined)) {
      return res.status(400).json({
        message: "Product quantity is too large.",
      });
    }

    quantities.set(productId, combined);
  }

  const safeCustomer = Object.fromEntries(
    requiredCustomerFields.map((field) => [
      field,
      field === "email" ? customerEmail : customer[field].trim(),
    ])
  );

  let session;

  try {
    session = await mongoose.startSession();

    let createdOrder = null;

    await session.withTransaction(async () => {
      const orderItems = [];
      let subtotalCents = 0;

      for (const [productId, quantity] of quantities) {
        const product = await Product.findById(productId).session(
          session
        );

        if (!product) {
          throw httpError(
            404,
            "A product in your bag no longer exists."
          );
        }

        const availableStock = Number(product.stock);

        if (
          !Number.isFinite(availableStock) ||
          availableStock < quantity
        ) {
          throw httpError(
            409,
            `Not enough stock for "${product.name}". Please update your bag.`
          );
        }

        const price = Number(product.price);

        if (!Number.isFinite(price) || price < 0) {
          throw httpError(
            500,
            "A product has an invalid price. Please contact the store."
          );
        }

        // Convert prices to integer cents to avoid floating-point
        // arithmetic when calculating order totals.
        const priceCents = Math.round(price * 100);
        const lineTotalCents = priceCents * quantity;

        if (
          !Number.isSafeInteger(priceCents) ||
          !Number.isSafeInteger(lineTotalCents) ||
          !Number.isSafeInteger(subtotalCents + lineTotalCents)
        ) {
          throw httpError(
            400,
            "The order total is too large."
          );
        }

        // Conditional update protects against stock being changed
        // after it was read. The update participates in this
        // transaction, so it rolls back if the order fails.
        const stockUpdate = await Product.updateOne(
          {
            _id: productId,
            stock: { $gte: quantity },
          },
          {
            $inc: { stock: -quantity },
          },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw httpError(
            409,
            `Not enough stock for "${product.name}". Please update your bag.`
          );
        }

        orderItems.push({
          productId: product._id,
          name: product.name,
          price: priceCents / 100,
          quantity,
        });

        subtotalCents += lineTotalCents;
      }

      const subtotal = subtotalCents / 100;

      // Validate and reserve the coupon inside the same transaction.
      let coupon = null;
      let discountCents = 0;

      if (couponCode) {
        coupon = await Coupon.findOne({
          code: couponCode,
        }).session(session);

        if (!coupon) {
          throw httpError(400, "Invalid coupon code.");
        }

        const now = new Date();

        if (!coupon.isActive) {
          throw httpError(400, "This coupon is inactive.");
        }

        if (
          coupon.startsAt &&
          now < new Date(coupon.startsAt)
        ) {
          throw httpError(400, "This coupon is not active yet.");
        }

        if (
          !coupon.expiresAt ||
          now > new Date(coupon.expiresAt)
        ) {
          throw httpError(400, "This coupon has expired.");
        }

        if (
          subtotal < Number(coupon.minOrderAmount || 0)
        ) {
          throw httpError(
            400,
            `Minimum order amount for this coupon is ₹${coupon.minOrderAmount}.`
          );
        }

        const usageLimit =
          coupon.usageLimit === null ||
          coupon.usageLimit === undefined ||
          coupon.usageLimit === ""
            ? null
            : Number(coupon.usageLimit);

        if (
          usageLimit !== null &&
          Number(coupon.usedCount || 0) >= usageLimit
        ) {
          throw httpError(
            400,
            "This coupon has reached its usage limit."
          );
        }

        let calculatedDiscount = 0;

        if (coupon.discountType === "percentage") {
          calculatedDiscount =
            (subtotalCents *
              Number(coupon.discountValue)) /
            100 /
            100;
        } else if (coupon.discountType === "fixed") {
          calculatedDiscount = Number(coupon.discountValue);
        } else {
          throw httpError(
            400,
            "This coupon has an invalid discount type."
          );
        }

        if (
          coupon.maxDiscount !== null &&
          coupon.maxDiscount !== undefined &&
          coupon.maxDiscount !== ""
        ) {
          calculatedDiscount = Math.min(
            calculatedDiscount,
            Number(coupon.maxDiscount)
          );
        }

        discountCents = Math.min(
          subtotalCents,
          Math.max(0, Math.round(calculatedDiscount * 100))
        );

        // Atomically increment usage. The transaction rolls this
        // back if stock deduction or order creation fails.
        const usageConditions = [
          { usageLimit: null },
          { usageLimit: { $exists: false } },
          { usageLimit: "" },
          {
            $expr: {
              $lt: [
                { $ifNull: ["$usedCount", 0] },
                "$usageLimit",
              ],
            },
          },
        ];

        const reservedCoupon = await Coupon.findOneAndUpdate(
          {
            _id: coupon._id,
            code: couponCode,
            isActive: true,
            expiresAt: { $gte: now },
            $and: [
              {
                $or: [
                  { startsAt: null },
                  { startsAt: { $exists: false } },
                  { startsAt: { $lte: now } },
                ],
              },
              {
                $or: usageConditions,
              },
            ],
          },
          {
            $inc: { usedCount: 1 },
          },
          {
            new: true,
            session,
          }
        );

        if (!reservedCoupon) {
          throw httpError(
            409,
            "This coupon is no longer available. Please try another coupon."
          );
        }

        coupon = reservedCoupon;
      }

      // Keep free delivery, matching the existing checkout.
      // Change this only when you implement server-side shipping rules.
      const deliveryFee = 0;

      const discountAmount = discountCents / 100;

      const total =
        (subtotalCents - discountCents) / 100 + deliveryFee;

      const isOnlinePayment = paymentMethod !== "cod";

      const paymentReference = isOnlinePayment
        ? `DEMO-${crypto
            .randomBytes(6)
            .toString("hex")
            .toUpperCase()}`
        : "";

      const order = new Order({
        orderNumber:
          `GM-${Date.now()}-${crypto
            .randomBytes(4)
            .toString("hex")
            .toUpperCase()}`,

        customerId: req.customerId || null,
        customer: safeCustomer,
        items: orderItems,
        subtotal,
        couponId: coupon ? coupon._id : null,
        couponCode: coupon ? coupon.code : "",
        discountAmount,
        deliveryFee,
        total,
        paymentMethod,
        paymentStatus: isOnlinePayment ? "Paid" : "Pending",
        paymentReference,
        paymentCompletedAt: isOnlinePayment ? new Date() : null,
        status: "Pending",
      });

      await order.save({ session });

      createdOrder = order;
    });

    return res.status(201).json({
      message: "Order placed successfully!",
      order: createdOrder,
    });
  } catch (error) {
    return sendApiError(
      res,
      error,
      "Unable to place your order. Please try again."
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

module.exports = router;
