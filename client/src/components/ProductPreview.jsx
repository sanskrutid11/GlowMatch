
import React from "react";
import VirtualMakeupPreview from "./VirtualMakeupPreview";

export default function ProductPreview({ product }) {
  if (!product) return null;

  if (product.previewEnabled !== true) {
    return null;
  }

  switch (product.previewType) {
    case "lip-color":
    case "foundation":
    case "eye-makeup":
    case "cheek-color":
      return (
        <VirtualMakeupPreview
          product={product}
          previewType={product.previewType}
        />
      );

    case "nail-color":
      return (
        <div className="product-preview-placeholder">
          Nail polish preview coming soon.
        </div>
      );

    case "hair-preview":
      return (
        <div className="product-preview-placeholder">
          Hair preview coming soon.
        </div>
      );

    case "product-visual":
    default:
      return (
        <div className="product-preview-placeholder">
          Product visualization only.
        </div>
      );
  }
}
