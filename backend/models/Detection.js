
const mongoose = require("mongoose");

const detectionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    image: {
      type: String,
      required: true
    },
    cropName: {
      type: String,
      required: true
    },
    diseaseName: {
      type: String,
      required: true
    },
    confidence: {
      type: Number,
      required: true
    },
    treatment: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Detection", detectionSchema);
