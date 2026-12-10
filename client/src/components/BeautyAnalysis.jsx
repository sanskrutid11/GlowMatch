import { useState } from "react";
import axios from "axios";
import {
  FilesetResolver,
  FaceLandmarker,
} from "@mediapipe/tasks-vision";
import {
  ScanFace,
  Palette,
  Sparkles,
  RefreshCw,
} from "lucide-react";

import "./BeautyAnalysis.css";

const API =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const token = () =>
  localStorage.getItem("glowmatch-customer-token");

let faceLandmarkerPromise;

async function getFaceLandmarker() {
  if (!faceLandmarkerPromise) {
    faceLandmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
      );

      return FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "/models/face_landmarker.task",
        },
        runningMode: "IMAGE",
        numFaces: 1,
      });
    })().catch((error) => {
      faceLandmarkerPromise = null;
      throw error;
    });
  }

  return faceLandmarkerPromise;
}

async function loadCustomerImage(type) {
  const response = await axios.get(
    `${API}/api/beauty-images/${type}`,
    {
      headers: {
        Authorization: `Bearer ${token()}`,
      },
      responseType: "blob",
    }
  );

  return URL.createObjectURL(response.data);
}

function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(
      new Error("Unable to read the uploaded image.")
    );

    image.src = url;
  });
}

async function analyzeFace() {
  const imageUrl = await loadCustomerImage("selfie");

  try {
    const image = await loadImageElement(imageUrl);
    const landmarker = await getFaceLandmarker();

    const result = landmarker.detect(image);

    const landmarks =
      result.faceLandmarks?.[0] || [];

    return {
      faceDetected: landmarks.length > 0,
      landmarkCount: landmarks.length,
    };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

function analyzeOutfitColors(image) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", {
    willReadFrequently: true,
  });

  const maxDimension = 160;

  const scale = Math.min(
    1,
    maxDimension / Math.max(image.width, image.height)
  );

  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));

  context.drawImage(
    image,
    0,
    0,
    canvas.width,
    canvas.height
  );

  const pixels = context.getImageData(
    0,
    0,
    canvas.width,
    canvas.height
  ).data;

  const colorCounts = {};

  for (let i = 0; i < pixels.length; i += 16) {
    const alpha = pixels[i + 3];

    if (alpha < 180) continue;

    const r = Math.round(pixels[i] / 32) * 32;
    const g = Math.round(pixels[i + 1] / 32) * 32;
    const b = Math.round(pixels[i + 2] / 32) * 32;

    const color = [
      Math.min(255, r),
      Math.min(255, g),
      Math.min(255, b),
    ];

    const hex =
      "#" +
      color
        .map((value) => value.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();

    colorCounts[hex] = (colorCounts[hex] || 0) + 1;
  }

  return Object.entries(colorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([color]) => color);
}

async function analyzeOutfit() {
  const imageUrl = await loadCustomerImage("outfit");

  try {
    const image = await loadImageElement(imageUrl);

    return {
      dominantColors: analyzeOutfitColors(image),
    };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export default function BeautyAnalysis() {
  const [loading, setLoading] = useState(false);
  const [faceResult, setFaceResult] = useState(null);
  const [outfitResult, setOutfitResult] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function runAnalysis() {
    setLoading(true);
    setMessage("");
    setError("");
    setFaceResult(null);
    setOutfitResult(null);

    let face = null;
    let outfit = null;

    try {
      try {
        face = await analyzeFace();
        setFaceResult(face);
      } catch (faceError) {
        console.error("Face analysis:", faceError);
      }

      try {
        outfit = await analyzeOutfit();
        setOutfitResult(outfit);
      } catch (outfitError) {
        console.error("Outfit analysis:", outfitError);
      }

      if (!face && !outfit) {
        throw new Error(
          "No analysis could be completed. Please check that both photos are uploaded."
        );
      }

      const payload = {};

      if (face) payload.faceAnalysis = face;
      if (outfit) payload.outfitAnalysis = outfit;

      await axios.post(
        `${API}/api/beauty-profile/analysis`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token()}`,
          },
        }
      );

      setMessage(
        "Your photo analysis is complete and saved!"
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Analysis failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="beauty-analysis-section">
      <div className="beauty-analysis-heading">
        <span className="beauty-profile-icon">
          <Sparkles size={22} />
        </span>

        <p className="beauty-profile-eyebrow">
          YOUR PERSONAL BEAUTY INSIGHTS
        </p>

        <h2>
          Discover Your <em>Look</em>
        </h2>

        <p>
          Analyse your uploaded selfie and outfit to prepare
          for personalized makeup recommendations.
        </p>
      </div>

      <button
        type="button"
        className="beauty-analysis-button"
        onClick={runAnalysis}
        disabled={loading}
      >
        {loading ? (
          <>
            <RefreshCw size={17} className="beauty-spin" />
            Analysing your photos...
          </>
        ) : (
          <>
            <Sparkles size={17} />
            Analyse my photos
          </>
        )}
      </button>

      {message && (
        <div className="beauty-profile-success">
          {message}
        </div>
      )}

      {error && (
        <div className="beauty-profile-error">
          {error}
        </div>
      )}

      {faceResult && (
        <div className="beauty-analysis-result">
          <div className="beauty-analysis-result-title">
            <ScanFace size={20} />
            <strong>Selfie analysis</strong>
          </div>

          {faceResult.faceDetected ? (
            <>
              <p>
                A face was detected successfully.
              </p>

              <p>
                Facial landmarks detected:{" "}
                <strong>{faceResult.landmarkCount}</strong>
              </p>

              <small>
                These landmarks can help position makeup
                effects in the virtual preview.
              </small>
            </>
          ) : (
            <p>
              No face was detected. Please upload a clear,
              front-facing selfie with good lighting.
            </p>
          )}
        </div>
      )}

      {outfitResult && (
        <div className="beauty-analysis-result">
          <div className="beauty-analysis-result-title">
            <Palette size={20} />
            <strong>Outfit colour palette</strong>
          </div>

          <p>
            Dominant colours detected in your outfit image:
          </p>

          <div className="beauty-color-palette">
            {outfitResult.dominantColors.map((color) => (
              <div
                className="beauty-color-item"
                key={color}
              >
                <span
                  className="beauty-color-swatch"
                  style={{ backgroundColor: color }}
                />

                <small>{color}</small>
              </div>
            ))}
          </div>

          <small>
            These are prominent image colours, not a precise
            classification of your outfit.
          </small>
        </div>
      )}
    </section>
  );
}