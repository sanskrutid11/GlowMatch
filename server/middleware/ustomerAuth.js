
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
    const decoded = jwt.verify(token, process.env.CUSTOMER_JWT_SECRET);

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
