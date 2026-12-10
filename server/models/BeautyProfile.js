const mongoose = require("mongoose");

const beautyProfileSchema = new mongoose.Schema(
  {
    faceAnalysis: {
  faceDetected: {
    type: Boolean,
    default: false,
  },
  landmarkCount: {
    type: Number,
    default: 0,
  },
  analyzedAt: {
    type: Date,
    default: null,
  },
},

outfitAnalysis: {
  dominantColors: {
    type: [String],
    default: [],
  },
  analyzedAt: {
    type: Date,
    default: null,
  },
},
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      unique: true,
    },

    skinType: {
      type: String,
      enum: [
        "Oily",
        "Dry",
        "Combination",
        "Normal",
        "Sensitive",
        "Not sure",
      ],
      default: "Not sure",
    },

    skinTone: {
      type: String,
      enum: [
        "Fair",
        "Light",
        "Medium",
        "Tan",
        "Deep",
        "Not sure",
      ],
      default: "Not sure",
    },

    undertone: {
      type: String,
      enum: ["Warm", "Cool", "Neutral", "Not sure"],
      default: "Not sure",
    },

    makeupStyle: {
      type: String,
      enum: [
        "Natural",
        "Soft glam",
        "Full glam",
        "Minimal",
        "Experimental",
        "Not sure",
      ],
      default: "Natural",
    },

    preferredCategories: {
      type: [String],
      default: [],
    },

    budget: {
      type: Number,
      min: 0,
      max: 100000,
      default: 3000,
    },
    selfieImage: {
  type: String,
  default: "",
},

outfitImage: {
  type: String,
  default: "",
},

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { timestamps: true }
);


module.exports =
  mongoose.models.BeautyProfile ||
  mongoose.model("BeautyProfile", beautyProfileSchema);