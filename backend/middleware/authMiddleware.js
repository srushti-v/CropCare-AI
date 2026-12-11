
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Not authorized. Please login first.");
  }

  try {
    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      throw new Error("User not found.");
    }

    return user;
  } catch (error) {
    throw new Error("Invalid or expired token.");
  }
};

module.exports = protect;
