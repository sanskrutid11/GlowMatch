
const WISHLIST_KEY = "glowmatch-wishlist";

export function addToWishlist(product) {
  if (!product?._id) {
    return { success: false, message: "Invalid product." };
  }

  try {
    const saved = JSON.parse(
      localStorage.getItem(WISHLIST_KEY) || "[]"
    );

    const wishlist = Array.isArray(saved) ? saved : [];

    const alreadyExists = wishlist.some(
      (item) => String(item._id) === String(product._id)
    );

    if (alreadyExists) {
      return {
        success: true,
        message: "This product is already in your wishlist.",
      };
    }

    wishlist.push(product);
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));

    return {
      success: true,
      message: "Product added to your wishlist!",
    };
  } catch (error) {
    console.error("Wishlist error:", error);

    return {
      success: false,
      message: "Could not save the wishlist. Please try again.",
    };
  }
}
