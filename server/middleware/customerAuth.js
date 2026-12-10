
const jwt = require("jsonwebtoken");

function requireCustomer(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      success: false,
      message: "Please log in to continue.",
    });
  }

  try {
    const secret = process.env.CUSTOMER_JWT_SECRET;

    if (!secret) {
      console.error("CUSTOMER_JWT_SECRET is missing from .env");
      return res.status(500).json({
        success: false,
        message: "Authentication is not configured.",
      });
    }

    const decoded = jwt.verify(token, secret);

    if (decoded.type !== "customer" || !decoded.customerId) {
      return res.status(401).json({
        success: false,
        message: "Invalid customer token.",
      });
    }

    req.customerId = decoded.customerId;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Your session is invalid or expired. Please log in again.",
    });
  }
}

module.exports = { requireCustomer };
