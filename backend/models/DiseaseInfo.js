
const mongoose = require("mongoose");

const diseaseInfoSchema = new mongoose.Schema(
  {
    plantName: {
      type: String,
      required: true,
      trim: true,
    },

    diseaseName: {
      type: String,
      required: true,
      trim: true,
    },

    overview: {
      type: String,
      default: "",
    },

    symptoms: {
      type: [String],
      default: [],
    },

    causes: {
      type: [String],
      default: [],
    },

    naturalManagement: {
      type: [String],
      default: [],
    },

    chemicalManagement: {
      type: [String],
      default: [],
    },

    precautions: {
      type: [String],
      default: [],
    },

    sources: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

diseaseInfoSchema.index(
  { plantName: 1, diseaseName: 1 },
  { unique: true }
);

module.exports = mongoose.model("DiseaseInfo", diseaseInfoSchema);
