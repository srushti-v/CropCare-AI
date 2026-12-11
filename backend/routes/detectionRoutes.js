
const protect = require("../middleware/authMiddleware");

const {
  saveDetection,
  getDetectionHistory
} = require("../controllers/detectionController");

const handleDetectionRoutes = async (req, pathname, body) => {
  if (
    pathname !== "/api/detections" ||
    !["POST", "GET"].includes(req.method)
  ) {
    return null;
  }

  try {
    const user = await protect(req);

    if (req.method === "POST") {
      if (!body.image) {
        return {
          statusCode: 400,
          data: {
            success: false,
            message: "Please upload a leaf image."
          }
        };
      }

      return await saveDetection(body, user);
    }

    if (req.method === "GET") {
      return await getDetectionHistory(user);
    }

  } catch (error) {
    return {
      statusCode: 401,
      data: {
        success: false,
        message: error.message
      }
    };
  }

  return null;
};

module.exports = handleDetectionRoutes;
