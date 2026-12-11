
const {
  registerUser,
  loginUser
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

const handleAuthRoutes = async (req, pathname, body) => {
  if (req.method === "POST" && pathname === "/api/auth/register") {
    return await registerUser(body);
  }

  if (req.method === "POST" && pathname === "/api/auth/login") {
    return await loginUser(body);
  }

  if (req.method === "GET" && pathname === "/api/auth/profile") {
    try {
      const user = await protect(req);

      return {
        statusCode: 200,
        data: {
          success: true,
          user
        }
      };
    } catch (error) {
      return {
        statusCode: 401,
        data: { success: false, message: error.message }
      };
    }
  }

  return null;
};

module.exports = handleAuthRoutes;
