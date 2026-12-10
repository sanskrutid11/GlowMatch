import { useEffect, useState } from "react";
import axios from "axios";
import {
  Camera,
  ImagePlus,
  Upload,
  X,
} from "lucide-react";

const API =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function BeautyImageUpload() {
  const token = localStorage.getItem(
    "glowmatch-customer-token"
  );

  const [selfie, setSelfie] = useState(null);
  const [outfit, setOutfit] = useState(null);

  const [selfieFile, setSelfieFile] = useState(null);
  const [outfitFile, setOutfitFile] = useState(null);

  const [uploading, setUploading] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let selfieUrl;
    let outfitUrl;

    async function loadSavedImages() {
      for (const type of ["selfie", "outfit"]) {
        try {
          const response = await axios.get(
            `${API}/api/beauty-images/${type}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              responseType: "blob",
            }
          );

          if (!active) return;

          const url = URL.createObjectURL(response.data);

          if (type === "selfie") {
            selfieUrl = url;
            setSelfie(url);
          } else {
            outfitUrl = url;
            setOutfit(url);
          }
        } catch (err) {
          if (err.response?.status !== 404) {
            console.error(`Unable to load ${type} image`, err);
          }
        }
      }
    }

    if (token) loadSavedImages();

    return () => {
      active = false;

      if (selfieUrl) URL.revokeObjectURL(selfieUrl);
      if (outfitUrl) URL.revokeObjectURL(outfitUrl);
    };
  }, [token]);

  function selectImage(type, file) {
    setMessage("");
    setError("");

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      return;
    }

    const preview = URL.createObjectURL(file);

    if (type === "selfie") {
      setSelfieFile(file);
      setSelfie(preview);
    } else {
      setOutfitFile(file);
      setOutfit(preview);
    }
  }

  async function uploadImage(type) {
    const file = type === "selfie" ? selfieFile : outfitFile;

    if (!file) {
      setError(`Please select a ${type} image first.`);
      return;
    }

    const formData = new FormData();

    // Append imageType before image because the server uses it
    // while creating the uploaded filename.
    formData.append("imageType", type);
    formData.append("image", file);

    setUploading(type);
    setMessage("");
    setError("");

    try {
      await axios.post(
        `${API}/api/beauty-images`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (type === "selfie") {
        setSelfieFile(null);
      } else {
        setOutfitFile(null);
      }

      setMessage(
        `${type === "selfie" ? "Selfie" : "Outfit image"} saved successfully.`
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Image upload failed. Please try again."
      );
    } finally {
      setUploading("");
    }
  }

  return (
    <section className="beauty-image-section">
      <div className="beauty-image-heading">
        <span className="beauty-profile-icon">
          <Camera size={22} />
        </span>

        <p className="beauty-profile-eyebrow">
          PERSONALIZE YOUR LOOK
        </p>

        <h2>
          Add Your <em>Photos</em>
        </h2>

        <p>
          Upload a selfie and an outfit photo to help us
          prepare personalized beauty recommendations.
        </p>
      </div>

      {message && (
        <div className="beauty-profile-success">{message}</div>
      )}

      {error && (
        <div className="beauty-profile-error">{error}</div>
      )}

      <div className="beauty-image-grid">
        <div className="beauty-image-card">
          <div className="beauty-image-card-title">
            <Camera size={18} />
            <strong>Your selfie</strong>
          </div>

          <label className="beauty-image-preview">
            {selfie ? (
              <img src={selfie} alt="Selfie preview" />
            ) : (
              <span>
                <ImagePlus size={35} />
                <small>Choose your selfie</small>
              </span>
            )}

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) =>
                selectImage("selfie", event.target.files[0])
              }
              hidden
            />
          </label>

          <p>Use a clear, front-facing photo.</p>

          <button
            type="button"
            className="beauty-profile-save"
            disabled={uploading !== ""}
            onClick={() => uploadImage("selfie")}
          >
            <Upload size={16} />
            {uploading === "selfie"
              ? "Uploading..."
              : "Upload selfie"}
          </button>
        </div>

        <div className="beauty-image-card">
          <div className="beauty-image-card-title">
            <ImagePlus size={18} />
            <strong>Your outfit</strong>
          </div>

          <label className="beauty-image-preview">
            {outfit ? (
              <img src={outfit} alt="Outfit preview" />
            ) : (
              <span>
                <ImagePlus size={35} />
                <small>Choose your outfit photo</small>
              </span>
            )}

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) =>
                selectImage("outfit", event.target.files[0])
              }
              hidden
            />
          </label>

          <p>Choose a photo showing your outfit clearly.</p>

          <button
            type="button"
            className="beauty-profile-save"
            disabled={uploading !== ""}
            onClick={() => uploadImage("outfit")}
          >
            <Upload size={16} />
            {uploading === "outfit"
              ? "Uploading..."
              : "Upload outfit"}
          </button>
        </div>
      </div>

      <p className="beauty-image-privacy">
        Your photos are associated with your customer account
        and are retrieved through authenticated requests.
        Only upload images you have permission to use.
      </p>
    </section>
  );
}