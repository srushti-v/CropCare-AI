
const Detection = require("../models/Detection");
const fs = require("fs/promises");
const path = require("path");

const AI_API_URL =
  "https://kumarjitc-indoor-plant-disease-gradio-app.hf.space/api/predict";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp"
];

// Custom error with HTTP status code
const createError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Validate the actual image file format using its file signature
const validateImage = (buffer, imageName) => {
  if (!buffer || buffer.length === 0) {
    throw createError("The uploaded image is empty.", 400);
  }

  if (buffer.length > MAX_IMAGE_SIZE) {
    throw createError(
      "Image size must not exceed 5 MB.",
      400
    );
  }

  const extension = path.extname(imageName).toLowerCase();

  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    throw createError(
      "Unsupported file format. Please upload JPG, PNG or WEBP.",
      400
    );
  }

  const isJPEG =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPNG =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  const isWEBP =
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";

  const validFormat =
    (isJPEG && [".jpg", ".jpeg"].includes(extension)) ||
    (isPNG && extension === ".png") ||
    (isWEBP && extension === ".webp");

  if (!validFormat) {
    throw createError(
      "The file content does not match a supported image format.",
      400
    );
  }
};

// Send the uploaded image to the Hugging Face model
const predictDisease = async (image) => {
  const uploadsDir = path.resolve(__dirname, "../uploads");

  const imageName = path.basename(image);
  const imagePath = path.resolve(uploadsDir, imageName);

  if (!imagePath.startsWith(uploadsDir + path.sep)) {
    throw createError("Invalid image path.", 400);
  }

  let imageBuffer;

  try {
    imageBuffer = await fs.readFile(imagePath);
  } catch (error) {
    if (error.code === "ENOENT") {
      throw createError(
        "Uploaded image could not be found. Please upload it again.",
        400
      );
    }

    throw error;
  }

  // Validate before sending anything to the AI model
  validateImage(imageBuffer, imageName);

  const formData = new FormData();

  formData.append(
    "file",
    new Blob([imageBuffer]),
    imageName
  );

  let response;

  try {
    response = await fetch(AI_API_URL, {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(30000)
    });
  } catch (error) {
    throw createError(
      "The AI service is currently unavailable. Please try again later.",
      502
    );
  }

  if (!response.ok) {
    console.error(
      "AI service response:",
      response.status
    );

    throw createError(
      "The AI service could not analyse this image. Please try again.",
      502
    );
  }

  let result;

  try {
    result = await response.json();
  } catch (error) {
    throw createError(
      "The AI service returned an invalid response.",
      502
    );
  }

  // Handle Gradio responses that wrap results in "data"
  if (result.data !== undefined) {
    result = result.data;
  }

  if (Array.isArray(result)) {
    result = result[0];
  }

  if (typeof result === "string") {
    try {
      result = JSON.parse(result);
    } catch {
      result = {
        display_name: result
      };
    }
  }

  if (!result || typeof result !== "object") {
    throw createError(
      "The AI service returned an unexpected result.",
      502
    );
  }

  const displayName =
    result.display_name ||
    result.prediction ||
    result.predicted_class ||
    result.class ||
    "";

  const parts = displayName.split(" - ");

  const cropName =
    result.plant ||
    result.crop ||
    result.cropName ||
    parts[0];

  const diseaseName =
    result.disease ||
    result.diseaseName ||
    result.predicted_disease ||
    parts[1];

  let confidence = Number(
    result.confidence ?? result.score
  );

  if (confidence <= 1) {
    confidence *= 100;
  }

  if (
    !cropName ||
    !diseaseName ||
    !Number.isFinite(confidence) ||
    confidence < 0 ||
    confidence > 100
  ) {
    throw createError(
      "The AI response did not contain valid prediction details.",
      502
    );
  }

  return {
    cropName: String(cropName).trim(),
    diseaseName: String(diseaseName).trim(),
    confidence: Number(confidence.toFixed(2))
  };
};

// Save AI-generated detection
const saveDetection = async (body, user) => {
  try {
    const { image } = body;

    if (
      !image ||
      typeof image !== "string" ||
      !image.trim()
    ) {
      return {
        statusCode: 400,
        data: {
          success: false,
          message: "Please upload a leaf image."
        }
      };
    }

    // Get prediction from AI model
    const prediction = await predictDisease(image);

    // Save prediction in MongoDB
    const detection = await Detection.create({
      user: user._id,
      image,
      cropName: prediction.cropName,
      diseaseName: prediction.diseaseName,
      confidence: prediction.confidence,
      treatment: ""
    });

    return {
      statusCode: 201,
      data: {
        success: true,
        message: "AI detection completed and saved successfully!",
        detection
      }
    };
  } catch (error) {
    console.error(
      "AI detection error:",
      error.message
    );

    return {
      statusCode: error.statusCode || 500,
      data: {
        success: false,
        message:
          error.statusCode === 400 || error.statusCode === 502
            ? error.message
            : "An internal error occurred while analysing the image."
      }
    };
  }
};

// Get detection history
const getDetectionHistory = async (user) => {
  try {
    const detections = await Detection.find({
      user: user._id
    }).sort({ createdAt: -1 });

    return {
      statusCode: 200,
      data: {
        success: true,
        count: detections.length,
        detections
      }
    };
  } catch (error) {
    console.error(
      "Detection history error:",
      error.message
    );

    return {
      statusCode: 500,
      data: {
        success: false,
        message: "Could not load detection history."
      }
    };
  }
};

module.exports = {
  saveDetection,
  getDetectionHistory
};