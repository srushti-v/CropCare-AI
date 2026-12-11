
const DiseaseInfo = require("../models/DiseaseInfo");

const getDiseaseInfo = async (plantName, diseaseName) => {
  try {
    if (!plantName || !diseaseName) {
      return {
        statusCode: 400,
        data: {
          success: false,
          message: "Plant name and disease name are required.",
        },
      };
    }

    const disease = await DiseaseInfo.findOne({
      plantName: {
        $regex: `^${plantName}$`,
        $options: "i",
      },
      diseaseName: {
        $regex: `^${diseaseName}$`,
        $options: "i",
      },
    });

    if (!disease) {
      return {
        statusCode: 404,
        data: {
          success: false,
          message: "Disease information is not available yet.",
        },
      };
    }

    return {
      statusCode: 200,
      data: {
        success: true,
        disease,
      },
    };
  } catch (error) {
    console.error("Disease information error:", error.message);

    return {
      statusCode: 500,
      data: {
        success: false,
        message: "Could not retrieve disease information.",
      },
    };
  }
};

module.exports = { getDiseaseInfo };
