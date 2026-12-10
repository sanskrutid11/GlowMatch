const express = require("express");
const BeautyProfile = require("../models/BeautyProfile");
const { requireCustomer } = require("../middleware/customerAuth");

const router = express.Router();

const allowedCategories = [
  "Face",
  "Eyes",
  "Lips",
  "Skincare",
  "Cheeks",
  "Nails",
  "Fragrance",
  "Tools",
  "Haircare",
  "Bath & Body",
];

router.use(requireCustomer);

// GET: Retrieve logged-in customer's beauty profile
router.get("/", async (req, res) => {
  try {
    const profile = await BeautyProfile.findOne({
      customer: req.customerId,
    });

    res.json({
      success: true,
      profile,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to load your beauty profile.",
    });
  }
});

// PUT: Save or update beauty profile
router.put("/", async (req, res) => {
  try {
    const {
      skinType,
      skinTone,
      undertone,
      makeupStyle,
      preferredCategories,
      budget,
      notes,
    } = req.body;

    const validSkinTypes = [
      "Oily", "Dry", "Combination",
      "Normal", "Sensitive", "Not sure",
    ];

    const validSkinTones = [
      "Fair", "Light", "Medium",
      "Tan", "Deep", "Not sure",
    ];

    const validUndertones = [
      "Warm", "Cool", "Neutral", "Not sure",
    ];

    const validStyles = [
      "Natural", "Soft glam", "Full glam",
      "Minimal", "Experimental", "Not sure",
    ];

    if (
      !validSkinTypes.includes(skinType) ||
      !validSkinTones.includes(skinTone) ||
      !validUndertones.includes(undertone) ||
      !validStyles.includes(makeupStyle)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select valid beauty preferences.",
      });
    }

    const parsedBudget = Number(budget);

    if (
      !Number.isFinite(parsedBudget) ||
      parsedBudget < 0 ||
      parsedBudget > 100000
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid budget.",
      });
    }

    const categories = Array.isArray(preferredCategories)
      ? preferredCategories
      : [];

    if (
      categories.some(
        (category) => !allowedCategories.includes(category)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product category.",
      });
    }

    if (
      typeof notes !== "string" ||
      notes.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Notes must not exceed 500 characters.",
      });
    }

    const profile = await BeautyProfile.findOneAndUpdate(
      { customer: req.customerId },
      {
        $set: {
          skinType,
          skinTone,
          undertone,
          makeupStyle,
          preferredCategories: [...new Set(categories)],
          budget: parsedBudget,
          notes: notes.trim(),
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.json({
      success: true,
      message: "Your beauty profile has been saved.",
      profile,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to save your beauty profile.",
    });
  }
});
// Save face and outfit analysis results
router.post("/analysis", async (req, res) => {
  try {
    const { faceAnalysis, outfitAnalysis } = req.body;

    const update = {};

    if (faceAnalysis !== undefined) {
      if (
        typeof faceAnalysis.faceDetected !== "boolean" ||
        !Number.isInteger(faceAnalysis.landmarkCount) ||
        faceAnalysis.landmarkCount < 0 ||
        faceAnalysis.landmarkCount > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid face analysis data.",
        });
      }

      update.faceAnalysis = {
        faceDetected: faceAnalysis.faceDetected,
        landmarkCount: faceAnalysis.landmarkCount,
        analyzedAt: new Date(),
      };
    }

    if (outfitAnalysis !== undefined) {
      const colors = outfitAnalysis.dominantColors;

      if (
        !Array.isArray(colors) ||
        colors.length > 5 ||
        colors.some(
          (color) =>
            typeof color !== "string" ||
            !/^#[0-9A-Fa-f]{6}$/.test(color)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid outfit colour data.",
        });
      }

      update.outfitAnalysis = {
        dominantColors: colors,
        analyzedAt: new Date(),
      };
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No analysis results provided.",
      });
    }

    const profile = await BeautyProfile.findOneAndUpdate(
      { customer: req.customerId },
      { $set: update },
      { new: true, runValidators: true }
    );

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Beauty profile not found.",
      });
    }

    res.json({
      success: true,
      message: "Analysis results saved successfully.",
      faceAnalysis: profile.faceAnalysis,
      outfitAnalysis: profile.outfitAnalysis,
    });
  } catch (error) {
    console.error("Analysis save error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to save analysis results.",
    });
  }
});
module.exports = router;