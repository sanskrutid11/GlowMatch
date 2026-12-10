const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const BeautyProfile = require("../models/BeautyProfile");
const { requireCustomer } = require("../middleware/customerAuth");

const router = express.Router();

const uploadRoot = path.join(__dirname, "..", "uploads");

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    const customerFolder = path.join(
      uploadRoot,
      String(req.customerId)
    );

    fs.mkdirSync(customerFolder, { recursive: true });

    callback(null, customerFolder);
  },

  filename: (req, file, callback) => {
    const extension = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
    }[file.mimetype];

    callback(
      null,
      `${req.body.imageType}-${crypto.randomUUID()}${extension}`
    );
  },
});

const fileFilter = (req, file, callback) => {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (!allowedTypes.includes(file.mimetype)) {
    return callback(
      new Error("Only JPG, PNG and WEBP images are allowed.")
    );
  }

  callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

router.use(requireCustomer);

// Upload selfie or outfit image
router.post("/", (req, res) => {
  upload.single("image")(req, res, async (uploadError) => {
    if (uploadError) {
      return res.status(400).json({
        success: false,
        message: uploadError.message,
      });
    }

    let newFilePath;

    try {
      const { imageType } = req.body;

      if (!["selfie", "outfit"].includes(imageType)) {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }

        return res.status(400).json({
          success: false,
          message: "Image type must be selfie or outfit.",
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image.",
        });
      }

      newFilePath = req.file.path;

      const profile = await BeautyProfile.findOne({
        customer: req.customerId,
      });

      if (!profile) {
        fs.unlinkSync(newFilePath);

        return res.status(404).json({
          success: false,
          message: "Please create your Beauty Profile first.",
        });
      }

      const field =
        imageType === "selfie"
          ? "selfieImage"
          : "outfitImage";

      const oldImage = profile[field];

      profile[field] =
        `/uploads/${req.customerId}/${req.file.filename}`;

      await profile.save();

      // Remove the previous image after the new one is saved.
      if (oldImage) {
        const oldPath = path.resolve(
          uploadRoot,
          String(req.customerId),
          path.basename(oldImage)
        );

        if (
          oldPath.startsWith(uploadRoot + path.sep) &&
          fs.existsSync(oldPath)
        ) {
          fs.unlinkSync(oldPath);
        }
      }

      res.json({
        success: true,
        message: `${imageType} uploaded successfully.`,
        imagePath: profile[field],
        profile,
      });
    } catch (error) {
      if (newFilePath && fs.existsSync(newFilePath)) {
        fs.unlinkSync(newFilePath);
      }

      console.error("Image upload error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to upload image.",
      });
    }
  });
});
// Retrieve an image belonging to the logged-in customer
router.get("/:imageType", async (req, res) => {
  try {
    const { imageType } = req.params;

    if (!["selfie", "outfit"].includes(imageType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid image type.",
      });
    }

    const profile = await BeautyProfile.findOne({
      customer: req.customerId,
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Beauty profile not found.",
      });
    }

    const field =
      imageType === "selfie"
        ? "selfieImage"
        : "outfitImage";

    if (!profile[field]) {
      return res.status(404).json({
        success: false,
        message: "Image not found.",
      });
    }

    const filename = path.basename(profile[field]);

    const imagePath = path.resolve(
      uploadRoot,
      String(req.customerId),
      filename
    );

    if (
      !imagePath.startsWith(uploadRoot + path.sep) ||
      !fs.existsSync(imagePath)
    ) {
      return res.status(404).json({
        success: false,
        message: "Image file not found.",
      });
    }

    res.setHeader("Cache-Control", "private, no-store");

    res.sendFile(imagePath);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve image.",
    });
  }
});
module.exports = router;