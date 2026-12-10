const orderRoutes = require("./routes/orderRoutes");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const productRoutes = require("./routes/productRoutes");
require("dotenv").config();
const adminAuthRoutes = require("./routes/adminAuthRoutes");
const app = express();
const customerAuthRoutes = require("./routes/customerAuth");
const customerOrderRoutes = require("./routes/customerOrders");
const beautyProfileRoutes = require("./routes/beautyProfileRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const adminReviewRoutes = require("./routes/adminReviewRoutes");
const beautyImageRoutes =
  require("./routes/beautyImageRoutes");
  const recommendationRoutes =
  require("./routes/recommendationRoutes");
  const couponRoutes = require("./routes/couponRoutes");
  const paymentRoutes = require("./routes/paymentRoutes");
// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin-auth", adminAuthRoutes);
app.use("/api/customer-auth", customerAuthRoutes);
app.use("/api/customer-orders", customerOrderRoutes);
app.use(
  "/api/beauty-profile",
  beautyProfileRoutes
);
app.use(
  "/api/beauty-images",
  beautyImageRoutes
);
app.use(
  "/api/recommendations",
  recommendationRoutes
);
app.use("/api/reviews", reviewRoutes);
app.use("/api/admin/reviews", adminReviewRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/payments", paymentRoutes);
// Test route
app.get("/", (req, res) => {
  res.send("Welcome to the GlowMatch API!");
});

// Health check route
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "GlowMatch backend is running!",
    database: mongoose.connection.readyState === 1
      ? "Connected"
      : "Disconnected",
  });
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully");

    app.listen(PORT, () => {
      console.log(`GlowMatch API running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
