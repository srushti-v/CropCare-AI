
const {
  getDiseaseInfo,
} = require("../controllers/diseaseInfoController");

const handleDiseaseInfoRoutes = async (req, pathname) => {
  if (pathname !== "/api/disease-info" || req.method !== "GET") {
    return null;
  }

  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    const plantName = url.searchParams.get("plantName");
    const diseaseName = url.searchParams.get("diseaseName");

    return await getDiseaseInfo(plantName, diseaseName);
  } catch (error) {
    console.error("Disease route error:", error.message);

    return {
      statusCode: 500,
      data: {
        success: false,
        message: "Could not process disease information request.",
      },
    };
  }
};

module.exports = handleDiseaseInfoRoutes;
