
const http = require("http");
const dotenv = require("dotenv");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");

dotenv.config();

const connectDB = require("./config/db");

const handleAuthRoutes = require("./routes/authRoutes");
const handleDetectionRoutes = require("./routes/detectionRoutes");
const handleDiseaseInfoRoutes = require("./routes/diseaseInfoRoutes");

const PORT = process.env.PORT || 5000;

const FRONTEND_URL = process.env.FRONTEND_URL;

const allowedOrigins = [
  FRONTEND_URL,
  "http://localhost:5173"
].filter(Boolean);

const UPLOADS_DIR = path.join(__dirname, "uploads");

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp"
];

// CORS configuration
const setCorsHeaders = (req, res) => {
  const origin = req.headers.origin;

  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader("Vary", "Origin");

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
};

// Send JSON response
const sendJSON = (res, statusCode, data, req) => {
  if (res.writableEnded) return;

  setCorsHeaders(req, res);

  res.writeHead(statusCode, {
    "Content-Type": "application/json"
  });

  res.end(JSON.stringify(data));
};

// Read incoming request data
const readRawBody = (req) => {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalSize = 0;
    let tooLarge = false;

    req.on("data", (chunk) => {
      totalSize += chunk.length;

      if (totalSize > MAX_FILE_SIZE) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }

      if (!tooLarge) {
        chunks.push(chunk);
      }
    });

    req.on("end", () => {
      if (tooLarge) {
        const error = new Error(
          "Upload exceeds the maximum allowed size of 5 MB."
        );

        error.statusCode = 413;
        return reject(error);
      }

      resolve(Buffer.concat(chunks));
    });

    req.on("error", reject);
  });
};

// Validate actual image format using file signature
const validateImage = (content, extension) => {
  if (!content || content.length === 0) {
    const error = new Error("The uploaded image is empty.");
    error.statusCode = 400;
    throw error;
  }

  if (content.length > MAX_FILE_SIZE) {
    const error = new Error("Image size must not exceed 5 MB.");
    error.statusCode = 413;
    throw error;
  }

  const isJPEG =
    content.length >= 3 &&
    content[0] === 0xff &&
    content[1] === 0xd8 &&
    content[2] === 0xff;

  const isPNG =
    content.length >= 8 &&
    content.subarray(0, 8).equals(
      Buffer.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a
      ])
    );

  const isWEBP =
    content.length >= 12 &&
    content.toString("ascii", 0, 4) === "RIFF" &&
    content.toString("ascii", 8, 12) === "WEBP";

  const validImage =
    (isJPEG && [".jpg", ".jpeg"].includes(extension)) ||
    (isPNG && extension === ".png") ||
    (isWEBP && extension === ".webp");

  if (!validImage) {
    const error = new Error(
      "Invalid image. Please upload a genuine JPG, PNG or WEBP file."
    );

    error.statusCode = 400;
    throw error;
  }
};

// Parse multipart image uploads without external packages
const parseMultipart = async (req, rawBody) => {
  const contentType = req.headers["content-type"] || "";

  const boundaryMatch = contentType.match(
    /boundary=(?:"([^"]+)"|([^;]+))/i
  );

  if (!boundaryMatch) {
    const error = new Error("Multipart boundary is missing.");
    error.statusCode = 400;
    throw error;
  }

  const boundary = (boundaryMatch[1] || boundaryMatch[2]).trim();
  const delimiter = Buffer.from(`--${boundary}`);

  const body = {};

  await fs.mkdir(UPLOADS_DIR, { recursive: true });

  let position = 0;
  let imageUploaded = false;

  while (true) {
    const boundaryPosition = rawBody.indexOf(
      delimiter,
      position
    );

    if (boundaryPosition === -1) {
      break;
    }

    position = boundaryPosition + delimiter.length;

    if (
      rawBody.subarray(position, position + 2).toString() === "--"
    ) {
      break;
    }

    if (
      rawBody.subarray(position, position + 2).toString() === "\r\n"
    ) {
      position += 2;
    }

    const headerEnd = rawBody.indexOf(
      Buffer.from("\r\n\r\n"),
      position
    );

    if (headerEnd === -1) {
      break;
    }

    const headers = rawBody
      .subarray(position, headerEnd)
      .toString("utf8");

    const nextBoundary = rawBody.indexOf(
      delimiter,
      headerEnd + 4
    );

    if (nextBoundary === -1) {
      break;
    }

    const contentEnd = nextBoundary - 2;

    const content = rawBody.subarray(
      headerEnd + 4,
      contentEnd
    );

    const nameMatch = headers.match(/name="([^"]+)"/i);
    const filenameMatch = headers.match(/filename="([^"]*)"/i);

    if (!nameMatch) {
      position = nextBoundary;
      continue;
    }

    const fieldName = nameMatch[1];

    if (filenameMatch && filenameMatch[1]) {
      if (imageUploaded) {
        const error = new Error(
          "Please upload only one image at a time."
        );

        error.statusCode = 400;
        throw error;
      }

      if (!["image", "file"].includes(fieldName)) {
        const error = new Error(
          "Use 'image' as the uploaded file field name."
        );

        error.statusCode = 400;
        throw error;
      }

      const originalName = path.basename(
        filenameMatch[1].replace(/\\/g, "/")
      );

      const extension = path.extname(originalName).toLowerCase();

      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        const error = new Error(
          "Only JPG, JPEG, PNG and WEBP images are allowed."
        );

        error.statusCode = 400;
        throw error;
      }

      validateImage(content, extension);

      const fileName = `${crypto.randomUUID()}${extension}`;

      const filePath = path.join(
        UPLOADS_DIR,
        fileName
      );

      await fs.writeFile(filePath, content, {
        flag: "wx"
      });

      body.image = `uploads/${fileName}`;
      imageUploaded = true;

    } else {
      body[fieldName] = content.toString("utf8");
    }

    position = nextBoundary;
  }

  if (!body.image) {
    const error = new Error(
      "Please upload an image using the 'image' field."
    );

    error.statusCode = 400;
    throw error;
  }

  return body;
};

// Read JSON or multipart request
const readBody = async (req) => {
  const rawBody = await readRawBody(req);

  const contentType = req.headers["content-type"] || "";

  if (contentType.includes("multipart/form-data")) {
    return await parseMultipart(req, rawBody);
  }

  if (contentType.includes("application/json")) {
    try {
      return rawBody.length
        ? JSON.parse(rawBody.toString("utf8"))
        : {};
    } catch {
      const error = new Error("Invalid JSON data.");
      error.statusCode = 400;
      throw error;
    }
  }

  return {};
};

// Create HTTP server
const server = http.createServer(async (req, res) => {
  const pathname = new URL(
    req.url,
    `http://${req.headers.host || "localhost"}`
  ).pathname;

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    setCorsHeaders(req, res);
    res.writeHead(204);
    return res.end();
  }

  // Backend root endpoint
  if (req.method === "GET" && pathname === "/") {
    return sendJSON(
      res,
      200,
      {
        success: true,
        message: "CropCare AI Backend is running!"
      },
      req
    );
  }

  // Health check endpoint
  if (req.method === "GET" && pathname === "/api/health") {
    return sendJSON(
      res,
      200,
      {
        success: true,
        message: "CropCare AI API is working!"
      },
      req
    );
  }

  try {
    const body = ["POST", "PUT", "PATCH"].includes(req.method)
      ? await readBody(req)
      : {};

    let result = await handleAuthRoutes(req, pathname, body);

    if (!result) {
      result = await handleDetectionRoutes(req, pathname, body);
    }

    if (!result) {
      result = await handleDiseaseInfoRoutes(req, pathname);
    }

    if (result) {
      return sendJSON(
        res,
        result.statusCode,
        result.data,
        req
      );
    }

    return sendJSON(
      res,
      404,
      {
        success: false,
        message: "Route not found."
      },
      req
    );

  } catch (error) {
    console.error("Server error:", error.message);

    return sendJSON(
      res,
      error.statusCode || 400,
      {
        success: false,
        message: error.message || "Something went wrong."
      },
      req
    );
  }
});

// Start server
const startServer = async () => {
  try {
    await connectDB();

    server.listen(PORT, "0.0.0.0", () => {
      console.log(`CropCare AI server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
