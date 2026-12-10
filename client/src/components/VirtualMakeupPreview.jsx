
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  FaceLandmarker,
  FilesetResolver,
} from "@mediapipe/tasks-vision";
import "./VirtualMakeupPreview.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const LIP_POINTS = [
  61, 185, 40, 39, 37, 0, 267, 269, 270, 409,
  291, 375, 321, 405, 314, 17, 84, 181, 91, 146,
];

const LEFT_EYE_POINTS = [33, 160, 158, 133, 153, 144];
const RIGHT_EYE_POINTS = [362, 385, 387, 263, 373, 380];

const SHADE_PRESETS = {
  nude: {
    lip: "#bd806f",
    blush: "#e9a39a",
    eye: "#a77b68",
  },
  rose: {
    lip: "#c52f68",
    blush: "#e982a0",
    eye: "#a66b8d",
  },
  berry: {
    lip: "#8e2455",
    blush: "#bd617e",
    eye: "#754665",
  },
  peach: {
    lip: "#ed826b",
    blush: "#f3a18b",
    eye: "#c18b72",
  },
};

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

function hexToRgb(hex) {
  const value = String(hex || "#c52f68").replace("#", "");

  const normalized =
    value.length === 3
      ? value.split("").map((char) => char + char).join("")
      : value;

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return { r: 197, g: 47, b: 104 };
  }

  const number = Number.parseInt(normalized, 16);

  return {
    r: (number >> 16) & 255,
    g: (number >> 8) & 255,
    b: number & 255,
  };
}

function hexToRgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha)})`;
}

function drawPolygonPath(ctx, landmarks, indices, width, height) {
  const points = indices.map((index) => landmarks[index]);

  if (points.some((point) => !point)) return false;

  ctx.beginPath();

  points.forEach((point, index) => {
    const x = point.x * width;
    const y = point.y * height;

    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });

  ctx.closePath();
  return true;
}



function drawEyeShadow(
  ctx,
  landmarks,
  indices,
  width,
  height,
  color,
  intensity
) {
  const points = indices.map((index) => landmarks[index]);

  if (points.length < 6 || points.some((point) => !point)) return;

  // First four landmarks follow the upper eyelid.
  const upperLid = points.slice(0, 4);

  // Find the centre of the eye.
  const centerX =
    points.reduce((sum, point) => sum + point.x, 0) / points.length;

  const centerY =
    points.reduce((sum, point) => sum + point.y, 0) / points.length;

  const offsetDistance = height * 0.028;

  // Move the upper eyelid points outward, away from the eyeball.
  const outerPoints = upperLid.map((point) => {
    const dx = point.x - centerX;
    const dy = point.y - centerY;
    const length = Math.sqrt(dx * dx + dy * dy) || 1;

    return {
      x: (point.x + (dx / length) * (offsetDistance / width)) * width,
      y: (point.y + (dy / length) * (offsetDistance / height)) * height,
    };
  });

  ctx.save();

  ctx.beginPath();

  // Follow the actual upper eyelid.
  upperLid.forEach((point, index) => {
    const x = point.x * width;
    const y = point.y * height;

    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });

  // Create a narrow shadow area above the eyelid.
  [...outerPoints].reverse().forEach((point) => {
    ctx.lineTo(point.x, point.y);
  });

  ctx.closePath();

  ctx.fillStyle = color;
  ctx.globalAlpha = clamp(intensity) * 0.45;
  ctx.filter = "blur(2px)";
  ctx.fill();

  ctx.restore();
}


/**
 * Applies colour inside the detected lip polygon while
 * retaining some of the original image texture.
 */
function drawLipColor(
  ctx,
  landmarks,
  width,
  height,
  color,
  intensity,
  finish
) {
  if (!drawPolygonPath(ctx, landmarks, LIP_POINTS, width, height)) {
    return;
  }

  const rgb = hexToRgb(color);
  const opacity = clamp(intensity);

  const imageData = ctx.getImageData(0, 0, width, height);
  const pixels = imageData.data;

  // Create a mask for the lip area.
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = width;
  maskCanvas.height = height;

  const maskCtx = maskCanvas.getContext("2d");
  if (!maskCtx) return;

  drawPolygonPath(maskCtx, landmarks, LIP_POINTS, width, height);

  maskCtx.fillStyle = "#fff";
  maskCtx.fill();

  const mask = maskCtx.getImageData(0, 0, width, height).data;

  // Blend the selected shade with the original lip pixels.
  for (let i = 0; i < pixels.length; i += 4) {
    if (mask[i + 3] === 0) continue;

    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];

    const luminance =
      0.299 * r + 0.587 * g + 0.114 * b;

    const texture = 0.72 + (luminance / 255) * 0.42;
    const alpha = opacity * (mask[i + 3] / 255);

    pixels[i] = Math.min(
      255,
      r * (1 - alpha) + rgb.r * texture * alpha
    );

    pixels[i + 1] = Math.min(
      255,
      g * (1 - alpha) + rgb.g * texture * alpha
    );

    pixels[i + 2] = Math.min(
      255,
      b * (1 - alpha) + rgb.b * texture * alpha
    );
  }

  ctx.putImageData(imageData, 0, 0);

  // Add a subtle highlight for glossy and metallic finishes.
  if (finish === "Glossy" || finish === "Metallic") {
    const upperLip = landmarks[0];
    const lowerLip = landmarks[17];

    if (upperLip && lowerLip) {
      ctx.save();

      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = finish === "Metallic" ? 0.2 : 0.13;
      ctx.fillStyle = "#fff";

      ctx.beginPath();

      ctx.ellipse(
        ((upperLip.x + lowerLip.x) / 2) * width,
        ((upperLip.y + lowerLip.y) / 2) * height,
        width * 0.025,
        height * 0.006,
        0,
        0,
        Math.PI * 2
      );

      ctx.fill();
      ctx.restore();
    }
  }
}

function drawBlush(
  ctx,
  landmarks,
  width,
  height,
  color,
  intensity
) {
  [50, 280].forEach((index) => {
    const point = landmarks[index];
    if (!point) return;

    const x = point.x * width;
    const y = point.y * height;

    const radius = Math.max(12, width * 0.035);

    const gradient = ctx.createRadialGradient(
      x,
      y,
      radius * 0.1,
      x,
      y,
      radius
    );

    gradient.addColorStop(
      0,
      hexToRgba(color, 0.8)
    );

    gradient.addColorStop(
      1,
      hexToRgba(color, 0)
    );

    ctx.save();

    ctx.globalAlpha = clamp(intensity);
    ctx.fillStyle = gradient;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });
}

export default function VirtualMakeupPreview({
  product,
  previewType,
}) {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const landmarkerRef = useRef(null);
  const imageUrlRef = useRef(null);

  const [selfieUrl, setSelfieUrl] = useState("");

  const [lipColor, setLipColor] = useState("#c52f68");
  const [blushColor, setBlushColor] = useState("#e982a0");
  const [eyeColor, setEyeColor] = useState("#a66b8d");

  const [status, setStatus] = useState("Loading your selfie...");
  const [ready, setReady] = useState(false);
  const [applying, setApplying] = useState(false);

  // Use the explicit prop first, then the product's saved preview type.
  const activePreviewType =
    previewType || product?.previewType || "";

  const isProductPreview = Boolean(product);

  const productColor =
    product?.previewColor || product?.shadeHex || "";

  const productFinish =
    product?.previewFinish || product?.finish || "Matte";

  const productIntensity = clamp(
    product?.previewIntensity ?? 0.62
  );

  // Select the correct colour based on the product type.
  const selectedProductColor = (() => {
    if (activePreviewType === "lip-color") {
      return productColor || lipColor;
    }

    if (activePreviewType === "cheek-color") {
      return productColor || blushColor;
    }

    if (activePreviewType === "eye-makeup") {
      return productColor || eyeColor;
    }

    return productColor || "#c52f68";
  })();

  // Load the customer's saved selfie.
  useEffect(() => {
    let active = true;

    const loadSelfie = async () => {
      try {
        const token = localStorage.getItem(
          "glowmatch-customer-token"
        );

        if (!token) {
          throw new Error(
            "Please log in to use Virtual Makeup Preview."
          );
        }

        const response = await axios.get(
          `${API_URL}/api/beauty-images/selfie`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            responseType: "blob",
          }
        );

        const url = URL.createObjectURL(response.data);

        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }

        imageUrlRef.current = url;
        setSelfieUrl(url);

        setStatus(
          "Selfie loaded. Your makeup preview is almost ready."
        );
      } catch (error) {
        if (active) {
          setStatus(
            error.response?.data?.message ||
              error.message ||
              "Unable to load your selfie. Upload one in Beauty Profile first."
          );
        }
      }
    };

    loadSelfie();

    return () => {
      active = false;

      if (imageUrlRef.current) {
        URL.revokeObjectURL(imageUrlRef.current);
        imageUrlRef.current = null;
      }
    };
  }, []);

  // Load MediaPipe Face Landmarker.
  useEffect(() => {
    let active = true;

    const loadFaceLandmarker = async () => {
      try {
        setStatus("Loading face analysis model...");

        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        const modelOptions = {
          modelAssetPath: "/models/face_landmarker.task",
        };

        let landmarker;

        try {
          landmarker = await FaceLandmarker.createFromOptions(
            vision,
            {
              baseOptions: {
                ...modelOptions,
                delegate: "GPU",
              },
              runningMode: "IMAGE",
              numFaces: 1,
            }
          );
        } catch (gpuError) {
          console.warn(
            "GPU unavailable. Trying CPU:",
            gpuError
          );

          landmarker = await FaceLandmarker.createFromOptions(
            vision,
            {
              baseOptions: {
                ...modelOptions,
                delegate: "CPU",
              },
              runningMode: "IMAGE",
              numFaces: 1,
            }
          );
        }

        if (!active) {
          landmarker.close();
          return;
        }

        landmarkerRef.current = landmarker;

        setReady(true);
        setStatus("Makeup preview is ready.");
      } catch (error) {
        console.error(
          "Face Landmarker loading error:",
          error
        );

        if (active) {
          setReady(false);

          setStatus(
            "Could not load the face analysis model. Check that face_landmarker.task exists in client/public/models."
          );
        }
      }
    };

    loadFaceLandmarker();

    return () => {
      active = false;

      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, []);

  // Apply a preset for the general makeup preview.
  const applyPreset = (presetName) => {
    const preset = SHADE_PRESETS[presetName];

    if (!preset) return;

    setLipColor(preset.lip);
    setBlushColor(preset.blush);
    setEyeColor(preset.eye);

    setStatus(
      `${presetName[0].toUpperCase()}${presetName.slice(1)} shades selected. Click Apply Makeup to preview.`
    );
  };

  // Apply the selected makeup to the selfie.
  const applyMakeup = () => {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;

    if (
      !image ||
      !canvas ||
      !landmarker ||
      !image.complete ||
      !image.naturalWidth
    ) {
      setStatus(
        "Please wait until your selfie and model are ready."
      );
      return;
    }

    if (
      isProductPreview &&
      ![
        "lip-color",
        "cheek-color",
        "eye-makeup",
        "foundation",
      ].includes(activePreviewType)
    ) {
      setStatus(
        "This product does not have a supported makeup preview type yet."
      );
      return;
    }

    setApplying(true);

    try {
      const width = image.naturalWidth;
      const height = image.naturalHeight;

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");

      if (!ctx) {
        throw new Error(
          "Unable to access the preview canvas."
        );
      }

      // Always start with the original selfie.
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0, width, height);

      const result = landmarker.detect(image);
      const landmarks = result.faceLandmarks?.[0];

      if (!landmarks) {
        setStatus(
          "No face detected. Please try another clear, front-facing selfie."
        );
        return;
      }

      const lipOnly = activePreviewType === "lip-color";
      const eyeOnly = activePreviewType === "eye-makeup";
      const cheekOnly = activePreviewType === "cheek-color";
      const foundationOnly =
        activePreviewType === "foundation";

      const showAll =
        !isProductPreview && !activePreviewType;

      // Eyeshadow preview.
      if (eyeOnly || showAll) {
        const color = eyeOnly
          ? selectedProductColor
          : eyeColor;

        const intensity = eyeOnly
          ? productIntensity
          : 0.38;

        drawEyeShadow(
          ctx,
          landmarks,
          LEFT_EYE_POINTS,
          width,
          height,
          color,
          intensity
        );

        drawEyeShadow(
          ctx,
          landmarks,
          RIGHT_EYE_POINTS,
          width,
          height,
          color,
          intensity
        );
      }

      // Lipstick preview.
      if (lipOnly || showAll) {
        const color = lipOnly
          ? selectedProductColor
          : lipColor;

        const intensity = lipOnly
          ? productIntensity
          : 0.48;

        const finish = lipOnly
          ? productFinish
          : "Satin";

        drawLipColor(
          ctx,
          landmarks,
          width,
          height,
          color,
          intensity,
          finish
        );
      }

      // Blush preview.
      if (cheekOnly || showAll) {
        const color = cheekOnly
          ? selectedProductColor
          : blushColor;

        const intensity = cheekOnly
          ? productIntensity
          : 0.55;

        drawBlush(
          ctx,
          landmarks,
          width,
          height,
          color,
          intensity
        );
      }

      // Foundation is not yet supported with accurate skin segmentation.
      if (foundationOnly) {
        setStatus(
          "Foundation preview is not yet fully implemented. Accurate skin segmentation is needed for a realistic foundation preview."
        );
      } else {
        setStatus(
          isProductPreview
            ? `${product?.name || "Product"} preview applied.`
            : "Your makeup preview has been applied!"
        );
      }
    } catch (error) {
      console.error("Makeup preview error:", error);

      setStatus(
        error.message ||
          "Unable to apply makeup. Please try another selfie."
      );
    } finally {
      setApplying(false);
    }
  };

  // Restore the original selfie.
  const resetPreview = () => {
    const image = imageRef.current;
    const canvas = canvasRef.current;

    if (
      !image ||
      !canvas ||
      !image.complete ||
      !image.naturalWidth
    ) {
      return;
    }

    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    ctx.clearRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    ctx.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    setStatus("Original selfie restored.");
  };

  // Draw the selfie when it finishes loading.
  const handleImageLoad = (event) => {
    const image = event.currentTarget;
    const canvas = canvasRef.current;

    if (!canvas) return;

    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;

    const ctx = canvas.getContext("2d");

    if (ctx) {
      ctx.drawImage(
        image,
        0,
        0,
        canvas.width,
        canvas.height
      );
    }
  };

  return (
    <section className="virtual-makeup-section">
      <div className="virtual-makeup-heading">
        <p>GLOWMATCH VIRTUAL BEAUTY</p>

        <h2>
          {product
            ? `Try ${product.name}`
            : "Virtual Makeup Preview"}
        </h2>

        <span>
          {product
            ? `Preview ${product.shadeName || product.name} on your uploaded selfie.`
            : "Experiment with makeup shades on your uploaded selfie."}
        </span>
      </div>

      <div className="virtual-makeup-layout">
        <div className="virtual-makeup-preview">
          {selfieUrl ? (
            <>
              <img
                ref={imageRef}
                src={selfieUrl}
                alt="Your uploaded selfie"
                className="virtual-makeup-source"
                onLoad={handleImageLoad}
                onError={() =>
                  setStatus(
                    "Unable to display your selfie. Please upload it again."
                  )
                }
              />

              <canvas
                ref={canvasRef}
                className="virtual-makeup-canvas"
              />
            </>
          ) : (
            <div className="virtual-makeup-empty">
              <p>{status}</p>
            </div>
          )}
        </div>

        <div className="virtual-makeup-controls">
          <h3>
            {product
              ? "Selected Product Shade"
              : "Choose Your Shades"}
          </h3>

          {product ? (
            <div className="product-preview-shade">
              <span
                className="product-preview-swatch"
                style={{
                  backgroundColor: selectedProductColor,
                }}
                aria-label={`Shade ${selectedProductColor}`}
              />

              <div>
                <strong>
                  {product.shadeName || product.name}
                </strong>

                <p>
                  {productFinish}
                  {" · "}
                  {product.coverage ||
                    "Coverage not specified"}
                </p>

                <small>{selectedProductColor}</small>

                <small>
                  Intensity:{" "}
                  {Math.round(productIntensity * 100)}%
                </small>
              </div>
            </div>
          ) : (
            <>
              <div className="virtual-makeup-presets">
                <p>Try a makeup look</p>

                <div className="virtual-makeup-preset-buttons">
                  {Object.keys(SHADE_PRESETS).map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => applyPreset(preset)}
                      >
                        {preset[0].toUpperCase() +
                          preset.slice(1)}
                      </button>
                    )
                  )}
                </div>
              </div>

              <label>
                Lipstick colour

                <input
                  type="color"
                  value={lipColor}
                  onChange={(event) =>
                    setLipColor(event.target.value)
                  }
                />
              </label>

              <label>
                Blush colour

                <input
                  type="color"
                  value={blushColor}
                  onChange={(event) =>
                    setBlushColor(event.target.value)
                  }
                />
              </label>

              <label>
                Eyeshadow colour

                <input
                  type="color"
                  value={eyeColor}
                  onChange={(event) =>
                    setEyeColor(event.target.value)
                  }
                />
              </label>
            </>
          )}

          <button
            type="button"
            onClick={applyMakeup}
            disabled={!ready || !selfieUrl || applying}
          >
            {applying
              ? "Applying..."
              : product
                ? "Try This Product"
                : "Apply Makeup"}
          </button>

          <button
            type="button"
            className="virtual-makeup-reset"
            onClick={resetPreview}
            disabled={!selfieUrl}
          >
            Reset Preview
          </button>

          <p
            className="virtual-makeup-status"
            role="status"
            aria-live="polite"
          >
            {status}
          </p>
        </div>
      </div>
    </section>
  );
}
