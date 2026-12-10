
const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");

const router = express.Router();

const razorpay = require("../config/razorpay");
const Payment = require("../models/Payment");
const Product = require("../models/Product");
const Coupon = require("../models/Coupon");
const Order = require("../models/Order");
const { requireCustomer } = require("../middleware/customerAuth");

// Allow guest checkout while identifying logged-in customers.
function optionalCustomer(req, res, next) {
  if (!req.headers.authorization) {
    return next();
  }

  return requireCustomer(req, res, next);
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function isTransactionUnavailable(error) {
  const message = String(error?.message || "");

  return (
    /Transaction numbers are only allowed on a replica set member or mongos/i.test(message) ||
    /transactions are not supported by the current topology/i.test(message) ||
    /replica set.*transaction|transaction.*replica set/i.test(message)
  );
}

function sendError(res, error, fallbackMessage) {
  if (isTransactionUnavailable(error)) {
    return res.status(503).json({
      message:
        "Secure order processing requires MongoDB transactions. Configure MongoDB as a replica set or use MongoDB Atlas.",
    });
  }

  if (error.statusCode) {
    return res.status(error.statusCode).json({
      message: error.message,
    });
  }

  console.error("Payment API error:", error);

  return res.status(500).json({
    message: fallbackMessage,
  });
}

// CREATE RAZORPAY ORDER
router.post("/create-order", optionalCustomer, async (req, res) => {
  try {
    const { customer, items, couponCode } = req.body || {};

    const requiredFields = [
      "name",
      "email",
      "phone",
      "address",
      "city",
      "state",
      "postalCode",
    ];

    if (
      !customer ||
      typeof customer !== "object" ||
      Array.isArray(customer) ||
      requiredFields.some(
        (field) =>
          typeof customer[field] !== "string" ||
          !customer[field].trim()
      )
    ) {
      return res.status(400).json({
        message: "Please provide all customer and delivery details.",
      });
    }

    const customerEmail = customer.email.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return res.status(400).json({
        message: "Your cart must contain between 1 and 100 products.",
      });
    }

    // Combine duplicate products.
    const quantities = new Map();

    for (const item of items) {
      const productId = String(item?.productId || "");
      const quantity = Number(item?.quantity);

      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({
          message: "Invalid product ID.",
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

    // Get product prices from MongoDB, never from the browser.
    const normalizedItems = [];
    let subtotalCents = 0;

    for (const [productId, quantity] of quantities) {
      const product = await Product.findById(productId);

      if (!product) {
        return res.status(404).json({
          message: "A product in your cart could not be found.",
        });
      }

      if (!Number.isFinite(Number(product.stock)) || quantity > product.stock) {
        return res.status(409).json({
          message: `${product.name} does not have enough stock.`,
        });
      }

      const priceCents = Math.round(Number(product.price) * 100);
      const lineTotalCents = priceCents * quantity;

      if (
        !Number.isSafeInteger(priceCents) ||
        priceCents < 0 ||
        !Number.isSafeInteger(lineTotalCents) ||
        !Number.isSafeInteger(subtotalCents + lineTotalCents)
      ) {
        return res.status(400).json({
          message: "The order amount is invalid or too large.",
        });
      }

      subtotalCents += lineTotalCents;

      normalizedItems.push({
        productId: product._id,
        name: product.name,
        price: priceCents / 100,
        quantity,
      });
    }

    const subtotal = subtotalCents / 100;

    // Validate coupon.
    let coupon = null;
    let discountCents = 0;

    if (typeof couponCode === "string" && couponCode.trim()) {
      const code = couponCode.trim().toUpperCase();
      const now = new Date();

      coupon = await Coupon.findOne({
        code,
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
        ],
      });

      if (!coupon) {
        return res.status(400).json({
          message: "This coupon is invalid or expired.",
        });
      }

      if (
        coupon.usageLimit != null &&
        Number(coupon.usedCount || 0) >= Number(coupon.usageLimit)
      ) {
        return res.status(400).json({
          message: "This coupon has reached its usage limit.",
        });
      }

      if (subtotal < Number(coupon.minOrderAmount || 0)) {
        return res.status(400).json({
          message: `Minimum order amount for this coupon is ₹${coupon.minOrderAmount}.`,
        });
      }

      let discount = 0;

      if (coupon.discountType === "percentage") {
        discount = (subtotalCents * Number(coupon.discountValue)) / 10000;
      } else if (coupon.discountType === "fixed") {
        discount = Number(coupon.discountValue);
      } else {
        return res.status(400).json({
          message: "This coupon has an invalid discount type.",
        });
      }

      if (coupon.maxDiscount != null) {
        discount = Math.min(discount, Number(coupon.maxDiscount));
      }

      discountCents = Math.min(
        subtotalCents,
        Math.max(0, Math.round(discount * 100))
      );
    }

    const deliveryFee = 0;
    const totalCents = subtotalCents - discountCents;

    if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
      return res.status(400).json({
        message: "Payment amount must be greater than zero.",
      });
    }

    const total = totalCents / 100;
    const amountInPaise = totalCents;

    // Create Razorpay order.
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `gm_${Date.now()}`,
    });

    try {
      await Payment.create({
        razorpayOrderId: razorpayOrder.id,
        customerId: req.customerId || null,
        customer: {
          name: customer.name.trim(),
          email: customerEmail,
          phone: customer.phone.trim(),
          address: customer.address.trim(),
          city: customer.city.trim(),
          state: customer.state.trim(),
          postalCode: customer.postalCode.trim(),
        },
        items: normalizedItems,
        couponId: coupon?._id || null,
        couponCode: coupon?.code || "",
        subtotal,
        discountAmount: discountCents / 100,
        deliveryFee,
        total,
        status: "Created",
      });
    } catch (databaseError) {
      // Do not leave an unused Razorpay order if saving its record fails.
      try {
        await razorpay.orders.cancel(razorpayOrder.id);
      } catch (cancelError) {
        console.error("Could not cancel unused Razorpay order:", cancelError.message);
      }

      throw databaseError;
    }

    return res.status(201).json({
      success: true,
      message: "Razorpay order created successfully.",
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: razorpayOrder.id,
      amount: amountInPaise,
      currency: "INR",
    });
  } catch (error) {
    return sendError(res, error, "Unable to create payment order.");
  }
});

// VERIFY RAZORPAY PAYMENT AND CREATE GLOWMATCH ORDER
router.post("/verify", optionalCustomer, async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = req.body || {};

  if (
    typeof razorpay_order_id !== "string" ||
    typeof razorpay_payment_id !== "string" ||
    typeof razorpay_signature !== "string"
  ) {
    return res.status(400).json({
      message: "Payment verification details are missing.",
    });
  }

  // Verify signature using the backend secret.
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  const receivedBuffer = Buffer.from(razorpay_signature, "hex");
  const expectedBuffer = Buffer.from(expectedSignature, "hex");

  if (
    receivedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
  ) {
    return res.status(400).json({
      message: "Payment signature verification failed.",
    });
  }

  let session;

  try {
    // Confirm that Razorpay itself reports the payment as captured.
    const razorpayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      razorpayPayment.order_id !== razorpay_order_id ||
      razorpayPayment.status !== "captured" ||
      razorpayPayment.currency !== "INR"
    ) {
      throw httpError(402, "Payment has not been successfully captured.");
    }

    session = await mongoose.startSession();

    let createdOrder = null;
    let alreadyProcessed = false;

    await session.withTransaction(async () => {
      const payment = await Payment.findOne({
        razorpayOrderId: razorpay_order_id,
      }).session(session);

      if (!payment) {
        throw httpError(404, "Payment record not found.");
      }

      // Prevent a payment from being used more than once.
      if (payment.status === "Paid") {
        const existingOrder = await Order.findOne({
          razorpayOrderId: razorpay_order_id,
        }).session(session);

        if (!existingOrder) {
          throw httpError(409, "Payment was processed but its order could not be found.");
        }

        createdOrder = existingOrder;
        alreadyProcessed = true;
        return;
      }

      if (payment.status !== "Created") {
        throw httpError(409, "This payment cannot be processed again.");
      }

      if (
        Number(razorpayPayment.amount) !== Math.round(payment.total * 100) ||
        Number(payment.total) <= 0
      ) {
        throw httpError(400, "Payment amount does not match the order.");
      }

      const orderItems = [];

      // Recheck and deduct stock atomically.
      for (const item of payment.items) {
        const stockUpdate = await Product.updateOne(
          {
            _id: item.productId,
            stock: { $gte: item.quantity },
          },
          {
            $inc: { stock: -item.quantity },
          },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw httpError(
            409,
            `Not enough stock for "${item.name}". Please contact the store.`
          );
        }

        orderItems.push({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        });
      }

      // Reserve coupon usage only after payment succeeds.
      let coupon = null;

      if (payment.couponCode) {
        const now = new Date();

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

        coupon = await Coupon.findOneAndUpdate(
          {
            _id: payment.couponId,
            code: payment.couponCode,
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

        if (!coupon) {
          throw httpError(
            409,
            "Payment succeeded, but the coupon is no longer available. Please contact the store."
          );
        }
      }

      const order = new Order({
        orderNumber: `GM-${Date.now()}-${crypto
          .randomBytes(4)
          .toString("hex")
          .toUpperCase()}`,
        customerId: payment.customerId || req.customerId || null,
        customer: payment.customer,
        items: orderItems,
        subtotal: payment.subtotal,
        couponId: coupon?._id || null,
        couponCode: coupon?.code || "",
        discountAmount: payment.discountAmount,
        deliveryFee: payment.deliveryFee,
        total: payment.total,
        paymentMethod: "razorpay",
        paymentStatus: "Paid",
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        paymentReference: razorpay_payment_id,
        paymentCompletedAt: new Date(),
        status: "Pending",
      });

      await order.save({ session });

      payment.status = "Paid";
      payment.razorpayPaymentId = razorpay_payment_id;
      await payment.save({ session });

      createdOrder = order;
    });

    return res.status(200).json({
      success: true,
      alreadyProcessed,
      message: alreadyProcessed
        ? "This payment was already processed."
        : "Payment verified and order placed successfully.",
      order: createdOrder,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to verify payment and place your order."
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

module.exports = router;
