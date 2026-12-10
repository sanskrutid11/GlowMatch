
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import {
  LayoutDashboard, Package, ShoppingCart, Plus, Search, RefreshCw,
  Pencil, Trash2, X, Eye, TrendingUp, Boxes, IndianRupee, Menu, Star,Tag,
} from "lucide-react";
import "./admin.css";

const API = "http://localhost:5000/api";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const emptyProduct = {
  name: "",
  brand: "",
  category: "Skincare",
  description: "",
  image: "",
  price: "",
  rating: "4.5",
  stock: "0",
};

const statuses = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export default function AdminDashboard() {
    const navigate = useNavigate();

function handleAdminLogout() {
  localStorage.removeItem("glowmatch-admin-token");
  delete axios.defaults.headers.common.Authorization;
  navigate("/admin/login", { replace: true });
}
  const [section, setSection] = useState("dashboard");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
const [reviewsLoading, setReviewsLoading] = useState(false);
const [reviewFilter, setReviewFilter] = useState("Pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [orderQuery, setOrderQuery] = useState("");
  const [productModal, setProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [saving, setSaving] = useState(false);
  const [imagePreviewFailed, setImagePreviewFailed] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [shippingForm, setShippingForm] = useState({
    courierName: "",
    trackingNumber: "",
    trackingUrl: "",
    estimatedDeliveryDate: "",
  });
  const [savingShipping, setSavingShipping] = useState(false);

  useEffect(() => {
    if (!selectedOrder) return;

    setShippingForm({
      courierName: selectedOrder.courierName || "",
      trackingNumber: selectedOrder.trackingNumber || "",
      trackingUrl: selectedOrder.trackingUrl || "",
      estimatedDeliveryDate: selectedOrder.estimatedDeliveryDate
        ? new Date(selectedOrder.estimatedDeliveryDate).toISOString().slice(0, 10)
        : "",
    });
  }, [selectedOrder]);
  const [mobileNav, setMobileNav] = useState(false);
  const [coupons, setCoupons] = useState([]);
const [couponLoading, setCouponLoading] = useState(false);
const [couponSaving, setCouponSaving] = useState(false);
const [couponModal, setCouponModal] = useState(false);
const [editingCoupon, setEditingCoupon] = useState(null);

const emptyCoupon = {
  code: "",
  description: "",
  discountType: "percentage",
  discountValue: "",
  minOrderAmount: "0",
  maxDiscount: "",
  usageLimit: "",
  expiresAt: "",
  isActive: true,
};

const [couponForm, setCouponForm] = useState(emptyCoupon);
const loadReviews = useCallback(async () => {
  setReviewsLoading(true);

  try {
    const token = localStorage.getItem("glowmatch-admin-token");

    const response = await axios.get(`${API}/admin/reviews`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    setReviews(
      Array.isArray(response.data)
        ? response.data
        : response.data.reviews || []
    );
  } catch (err) {
    setError(
      err.response?.data?.message || "Could not load customer reviews."
    );
  } finally {
    setReviewsLoading(false);
  }
}, []);


async function updateReviewStatus(reviewId, status) {
  setError("");
  setNotice("");

  try {
    const token = localStorage.getItem("glowmatch-admin-token");

    const response = await axios.patch(
      `${API}/admin/reviews/${reviewId}/status`,
      { status },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const updatedReview = response.data.review;

    setReviews((current) =>
      current.map((review) =>
        review._id === reviewId
          ? { ...review, ...updatedReview }
          : review
      )
    );

    setNotice(`Review ${status.toLowerCase()} successfully.`);
  } catch (err) {
    setError(
      err.response?.data?.message || "Could not update review status."
    );
  }
}
  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [productResponse, orderResponse] = await Promise.all([
        axios.get(`${API}/products`),
        axios.get(`${API}/orders`),
      ]);

      const productData = productResponse.data;
      const orderData = orderResponse.data;

      setProducts(
        Array.isArray(productData)
          ? productData
          : productData.products || []
      );

      setOrders(
        Array.isArray(orderData)
          ? orderData
          : orderData.orders || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load admin data. Check that the backend is running and the admin routes are installed."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalSales = useMemo(
    () =>
      orders
        .filter((order) => order.status !== "Cancelled")
        .reduce(
          (sum, order) => sum + (Number(order.total) || 0),
          0
        ),
    [orders]
  );

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const lowStock = products.filter(
    (product) => Number(product.stock) <= 5
  ).length;

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.brand} ${product.category}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  const filteredOrders = orders.filter((order) =>
    `${order.orderNumber || order._id} ${
      order.customer?.name || ""
    } ${order.customer?.email || ""} ${order.status || ""}`
      .toLowerCase()
      .includes(orderQuery.toLowerCase())
  );

  function openAddProduct() {
    setEditingProduct(null);
    setProductForm(emptyProduct);
    setError("");
    setImagePreviewFailed(false);
    setProductModal(true);
  }

  function openEditProduct(product) {
    setEditingProduct(product);

    setProductForm({
      name: product.name || "",
      brand: product.brand || "",
      category: product.category || "Skincare",
      description: product.description || "",
      image: product.image || "",
      price: String(product.price ?? ""),
      rating: String(product.rating ?? "4.5"),
      stock: String(product.stock ?? "0"),
    });

    setError("");
    setImagePreviewFailed(false);
    setProductModal(true);
  }

  function changeProductField(event) {
  const { name, value } = event.target;

  if (name === "image") {
    setImagePreviewFailed(false);
  }

  setProductForm((current) => ({
    ...current,
    [name]: value,
  }));
}

  async function saveProduct(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    const payload = {
      ...productForm,
      name: productForm.name.trim(),
      brand: productForm.brand.trim(),
      description: productForm.description.trim(),
      image: productForm.image.trim(),
      price: Number(productForm.price),
      rating: Number(productForm.rating),
      stock: Number(productForm.stock),
    };

    if (
      !payload.name ||
      !payload.category ||
      !Number.isFinite(payload.price) ||
      payload.price < 0 ||
      !Number.isInteger(payload.stock) ||
      payload.stock < 0 ||
      !Number.isFinite(payload.rating) ||
      payload.rating < 0 ||
      payload.rating > 5
    ) {
      setError(
        "Enter a product name, valid price, rating from 0–5, and non-negative whole-number stock."
      );
      setSaving(false);
      return;
    }

    try {
      if (editingProduct) {
        await axios.put(
          `${API}/products/${editingProduct._id}`,
          payload
        );
        setNotice("Product updated successfully.");
      } else {
        await axios.post(`${API}/products`, payload);
        setNotice("Product added successfully.");
      }

      setProductModal(false);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not save product. Verify the product API routes."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product) {
    if (
      !window.confirm(
        `Delete "${product.name}"? This cannot be undone.`
      )
    ) {
      return;
    }

    setError("");
    setNotice("");

    try {
      await axios.delete(`${API}/products/${product._id}`);

      setProducts((current) =>
        current.filter((item) => item._id !== product._id)
      );

      setNotice("Product deleted.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not delete product."
      );
    }
  }

  async function saveShippingDetails(event) {
    event.preventDefault();

    if (!selectedOrder) return;

    setError("");
    setNotice("");
    setSavingShipping(true);

    try {
      const token = localStorage.getItem("glowmatch-admin-token");

      const response = await axios.patch(
        `${API}/orders/${selectedOrder._id}/shipping`,
        shippingForm,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const updated = response.data.order || response.data;

      setOrders((current) =>
        current.map((order) =>
          order._id === selectedOrder._id
            ? { ...order, ...updated }
            : order
        )
      );

      setSelectedOrder((current) =>
        current?._id === selectedOrder._id
          ? { ...current, ...updated }
          : current
      );

      setNotice("Shipping details saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not save shipping details. Please try again."
      );
    } finally {
      setSavingShipping(false);
    }
  }

  async function updateOrderStatus(orderId, status) {
    setError("");
    setNotice("");

    try {
      const response = await axios.patch(
        `${API}/orders/${orderId}/status`,
        { status }
      );

      const updated = response.data.order || response.data;

      setOrders((current) =>
        current.map((order) =>
          order._id === orderId
            ? { ...order, ...updated }
            : order
        )
      );

      setSelectedOrder((current) =>
        current?._id === orderId
          ? { ...current, ...updated }
          : current
      );

      setNotice("Order status updated.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not update order status."
      );
    }
  }

async function loadCoupons() {
  setCouponLoading(true);

  try {
    const token = localStorage.getItem("glowmatch-admin-token");

    const response = await axios.get(`${API}/coupons`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    setCoupons(
      Array.isArray(response.data)
        ? response.data
        : response.data.coupons || []
    );
  } catch (err) {
    setError(
      err.response?.data?.message || "Could not load coupons."
    );
  } finally {
    setCouponLoading(false);
  }
}

function openAddCoupon() {
  setEditingCoupon(null);
  setCouponForm(emptyCoupon);
  setError("");
  setCouponModal(true);
}

function openEditCoupon(coupon) {
  setEditingCoupon(coupon);

  setCouponForm({
    code: coupon.code || "",
    description: coupon.description || "",
    discountType: coupon.discountType || "percentage",
    discountValue: String(coupon.discountValue ?? ""),
    minOrderAmount: String(coupon.minOrderAmount ?? 0),
    maxDiscount: coupon.maxDiscount == null
      ? ""
      : String(coupon.maxDiscount),
    usageLimit: coupon.usageLimit == null
      ? ""
      : String(coupon.usageLimit),
    expiresAt: coupon.expiresAt
      ? new Date(coupon.expiresAt).toISOString().slice(0, 10)
      : "",
    isActive: coupon.isActive,
  });

  setError("");
  setCouponModal(true);
}

async function saveCoupon(event) {
  event.preventDefault();
  setError("");
  setNotice("");

  const token = localStorage.getItem("glowmatch-admin-token");

  const payload = {
    ...couponForm,
    code: couponForm.code.trim().toUpperCase(),
    discountValue: Number(couponForm.discountValue),
    minOrderAmount: Number(couponForm.minOrderAmount || 0),
    maxDiscount: couponForm.maxDiscount === ""
      ? null
      : Number(couponForm.maxDiscount),
    usageLimit: couponForm.usageLimit === ""
      ? null
      : Number(couponForm.usageLimit),
    expiresAt: new Date(
      `${couponForm.expiresAt}T23:59:59`
    ).toISOString(),
  };

  if (
    !payload.code ||
    !Number.isFinite(payload.discountValue) ||
    payload.discountValue <= 0 ||
    (payload.discountType === "percentage" &&
      payload.discountValue > 100) ||
    !Number.isFinite(payload.minOrderAmount) ||
    payload.minOrderAmount < 0 ||
    (payload.maxDiscount !== null &&
      (!Number.isFinite(payload.maxDiscount) ||
        payload.maxDiscount < 0)) ||
    (payload.usageLimit !== null &&
      (!Number.isInteger(payload.usageLimit) ||
        payload.usageLimit < 1)) ||
    !couponForm.expiresAt
  ) {
    setError("Please enter valid coupon details.");
    return;
  }

  setCouponSaving(true);

  try {
    const config = {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };

    if (editingCoupon) {
      await axios.patch(
        `${API}/coupons/${editingCoupon._id}`,
        payload,
        config
      );
      setNotice("Coupon updated successfully.");
    } else {
      await axios.post(
        `${API}/coupons`,
        payload,
        config
      );
      setNotice("Coupon created successfully.");
    }

    setCouponModal(false);
    await loadCoupons();
  } catch (err) {
    setError(
      err.response?.data?.message || "Could not save coupon."
    );
  } finally {
    setCouponSaving(false);
  }
}

async function deleteCoupon(coupon) {
  if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;

  try {
    const token = localStorage.getItem("glowmatch-admin-token");

    await axios.delete(`${API}/coupons/${coupon._id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    setNotice("Coupon deleted successfully.");
    await loadCoupons();
  } catch (err) {
    setError(
      err.response?.data?.message || "Could not delete coupon."
    );
  }
}


  const navItems = [
    {
      id: "dashboard",
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      id: "products",
      label: "Products",
      icon: Package,
    },
    {
      id: "orders",
      label: "Orders",
      icon: ShoppingCart,
    },
    {
  id: "coupons",
  label: "Coupons",
  icon: Tag,
},
    {
  id: "reviews",
  label: "Reviews",
  icon: Star,
},
  ];

  return (
    <div className="gm-admin">
      <aside
        className={`gm-admin-sidebar ${
          mobileNav ? "is-open" : ""
        }`}
      >
        <a
          className="gm-admin-brand"
          href="/"
          aria-label="GlowMatch home"
        >
          <span className="gm-brand-mark">G</span>
          <span>
            glowmatch
            <small>ADMIN STUDIO</small>
          </span>
        </a>

        <p className="gm-sidebar-label">WORKSPACE</p>

        <nav
          className="gm-admin-nav"
          aria-label="Admin navigation"
        >
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={section === id ? "active" : ""}
              onClick={() => {
  setSection(id);
  setMobileNav(false);

  if (id === "reviews") {
    loadReviews();
  }

  if (id === "coupons") {
    loadCoupons();
  }
}}
            >
              <Icon size={18} />
              <span>{label}</span>

              {id === "orders" && pendingOrders > 0 && (
                <em>{pendingOrders}</em>
              )}
            </button>
          ))}
        </nav>

        <div className="gm-sidebar-bottom">
          <div className="gm-admin-avatar">GM</div>
          <div>
            <strong>Store Admin</strong>
            <span>GlowMatch Store</span>
          </div>
        </div>
      </aside>

      <main className="gm-admin-main">
        <header className="gm-admin-topbar">
          <button
            className="gm-icon-btn gm-mobile-menu"
            onClick={() => setMobileNav((value) => !value)}
            aria-label="Toggle navigation"
          >
            <Menu size={20} />
          </button>

          <div>
            <span className="gm-topbar-kicker">
              GLOWMATCH / ADMIN
            </span>
            <h1>
              {section === "dashboard"
                ? "Overview"
                : section === "products"
  ? "Products"
  : section === "orders"
    ? "Orders"
    : section === "coupons"
      ? "Coupons"
      : "Reviews"}
            </h1>
          </div>

          <div className="gm-topbar-actions">
            <span className="gm-status-dot">
              Store workspace
            </span>

            <button
              className="gm-icon-btn"
              onClick={loadData}
              title="Refresh data"
              aria-label="Refresh data"
            >
              <RefreshCw size={18} />
            </button>

            <a className="gm-store-link" href="/">
              View store ↗
            </a>

            <button
    type="button"
    onClick={handleAdminLogout}
    className="admin-logout-button"
  >
    <LogOut size={17} />
    <span>Logout</span>
  </button>

          </div>
        </header>

        {error && (
          <div className="gm-alert gm-alert-error" role="alert">
            {error}
            <button
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {notice && (
          <div className="gm-alert gm-alert-success" role="status">
            {notice}
            <button
              onClick={() => setNotice("")}
              aria-label="Dismiss notice"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {section === "dashboard" && (
          <>
            <section className="gm-welcome-panel">
              <div>
                <span className="gm-eyebrow">
                  YOUR BEAUTY BUSINESS, AT A GLANCE
                </span>

                <h2>Welcome to your studio.</h2>

                <p>
                  Manage your products, keep an eye on orders,
                  and help every customer find their glow.
                </p>

                <button
                  className="gm-primary-btn"
                  onClick={openAddProduct}
                >
                  <Plus size={17} /> Add a product
                </button>
              </div>

              <div className="gm-welcome-art" aria-hidden="true">
                <span>✦</span>
                <i>G</i>
                <b>glow</b>
              </div>
            </section>

            <section className="gm-stat-grid">
              <StatCard
                icon={IndianRupee}
                label="Sales value"
                value={money(totalSales)}
                note="Excludes cancelled orders"
              />

              <StatCard
                icon={ShoppingCart}
                label="Total orders"
                value={orders.length}
                note={`${pendingOrders} pending`}
              />

              <StatCard
                icon={Boxes}
                label="Products"
                value={products.length}
                note={`${lowStock} low-stock items`}
              />

              <StatCard
                icon={TrendingUp}
                label="Units in stock"
                value={products.reduce(
                  (sum, item) =>
                    sum + (Number(item.stock) || 0),
                  0
                )}
                note="Across all products"
              />
            </section>

            <section className="gm-panel">
              <div className="gm-panel-heading">
                <div>
                  <span className="gm-eyebrow">
                    LATEST ACTIVITY
                  </span>
                  <h2>Recent orders</h2>
                </div>

                <button
                  className="gm-text-btn"
                  onClick={() => setSection("orders")}
                >
                  View all orders ↗
                </button>
              </div>

              {loading ? (
                <Loading />
              ) : orders.length === 0 ? (
                <EmptyState text="No orders yet. New customer orders will appear here." />
              ) : (
                <div className="gm-table-wrap">
                  <table className="gm-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>

                    <tbody>
                      {[...orders]
                        .sort(
                          (a, b) =>
                            new Date(b.createdAt || 0) -
                            new Date(a.createdAt || 0)
                        )
                        .slice(0, 5)
                        .map((order) => (
                          <tr key={order._id}>
                            <td className="gm-order-id">
                              {order.orderNumber ||
                                order._id?.slice(-8)}
                            </td>

                            <td>
                              <strong>
                                {order.customer?.name || "Customer"}
                              </strong>
                              <small>
                                {order.customer?.email || "—"}
                              </small>
                            </td>

                            <td>{dateLabel(order.createdAt)}</td>
                            <td>{money(order.total)}</td>
                            <td>
                              <StatusPill status={order.status} />
                            </td>

                            <td>
                              <button
                                className="gm-icon-btn"
                                onClick={() =>
                                  setSelectedOrder(order)
                                }
                                aria-label="View order"
                              >
                                <Eye size={17} />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="gm-panel">
              <div className="gm-panel-heading">
                <div>
                  <span className="gm-eyebrow">
                    INVENTORY WATCH
                  </span>
                  <h2>Low-stock products</h2>
                </div>

                <button
                  className="gm-text-btn"
                  onClick={() => setSection("products")}
                >
                  Manage products ↗
                </button>
              </div>

              {loading ? (
                <Loading />
              ) : products.filter(
                  (product) => Number(product.stock) <= 5
                ).length === 0 ? (
                <EmptyState text="All products have more than five units in stock." />
              ) : (
                <div className="gm-low-stock-list">
                  {products
                    .filter(
                      (product) => Number(product.stock) <= 5
                    )
                    .slice(0, 6)
                    .map((product) => (
                      <div
                        className="gm-low-stock-item"
                        key={product._id}
                      >
                        <ProductThumb product={product} />

                        <div className="gm-low-stock-name">
                          <strong>{product.name}</strong>
                          <span>{product.category}</span>
                        </div>

                        <span
                          className={`gm-stock-count ${
                            Number(product.stock) === 0 ? "out" : ""
                          }`}
                        >
                          {product.stock} left
                        </span>

                        <button
                          className="gm-icon-btn"
                          onClick={() => {
                            setSection("products");
                            openEditProduct(product);
                          }}
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil size={16} />
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </section>
          </>
        )}

        {section === "products" && (
          <section className="gm-panel gm-page-panel">
            <div className="gm-panel-heading gm-products-heading">
              <div>
                <span className="gm-eyebrow">YOUR CATALOGUE</span>
                <h2>
                  All products{" "}
                  <span className="gm-count-pill">
                    {products.length}
                  </span>
                </h2>
                <p>
                  Keep your beauty collection fresh and in stock.
                </p>
              </div>

              <button
                className="gm-primary-btn"
                onClick={openAddProduct}
              >
                <Plus size={17} /> Add product
              </button>
            </div>

            <div className="gm-toolbar">
              <label className="gm-search">
                <Search size={17} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search name, brand, category..."
                />
              </label>

              <button
                className="gm-secondary-btn"
                onClick={loadData}
              >
                <RefreshCw size={15} /> Refresh
              </button>
            </div>

            {loading ? (
              <Loading />
            ) : filteredProducts.length === 0 ? (
              <EmptyState text="No matching products. Add a product or change your search." />
            ) : (
              <div className="gm-table-wrap">
                <table className="gm-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Rating</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr key={product._id}>
                        <td>
                          <div className="gm-product-cell">
                            <ProductThumb product={product} />
                            <div>
                              <strong>{product.name}</strong>
                              <small>
                                {product.brand || "GlowMatch"}
                              </small>
                            </div>
                          </div>
                        </td>

                        <td>{product.category}</td>
                        <td>{money(product.price)}</td>

                        <td>
                          <span
                            className={`gm-stock-count ${
                              Number(product.stock) <= 5
                                ? "out"
                                : ""
                            }`}
                          >
                            {product.stock}
                          </span>
                        </td>

                        <td>
                          ★ {Number(product.rating || 0).toFixed(1)}
                        </td>

                        <td>
                          <div className="gm-row-actions">
                            <button
                              className="gm-icon-btn"
                              onClick={() => openEditProduct(product)}
                              aria-label={`Edit ${product.name}`}
                              title="Edit"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              className="gm-icon-btn gm-danger-icon"
                              onClick={() => deleteProduct(product)}
                              aria-label={`Delete ${product.name}`}
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {section === "orders" && (
          <section className="gm-panel gm-page-panel">
            <div className="gm-panel-heading">
              <div>
                <span className="gm-eyebrow">
                  CUSTOMER PURCHASES
                </span>
                <h2>
                  Order management{" "}
                  <span className="gm-count-pill">
                    {orders.length}
                  </span>
                </h2>
                <p>
                  Review orders and keep their status up to date.
                </p>
              </div>
            </div>

            <div className="gm-toolbar">
              <label className="gm-search">
                <Search size={17} />
                <input
                  value={orderQuery}
                  onChange={(event) =>
                    setOrderQuery(event.target.value)
                  }
                  placeholder="Search order, customer, status..."
                />
              </label>

              <button
                className="gm-secondary-btn"
                onClick={loadData}
              >
                <RefreshCw size={15} /> Refresh
              </button>
            </div>

            {loading ? (
              <Loading />
            ) : filteredOrders.length === 0 ? (
              <EmptyState text="No orders found." />
            ) : (
              <div className="gm-table-wrap">
                <table className="gm-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Placed</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Details</th>
                    </tr>
                  </thead>

                  <tbody>
                    {[...filteredOrders]
                      .sort(
                        (a, b) =>
                          new Date(b.createdAt || 0) -
                          new Date(a.createdAt || 0)
                      )
                      .map((order) => (
                        <tr key={order._id}>
                          <td className="gm-order-id">
                            {order.orderNumber ||
                              order._id?.slice(-8)}
                          </td>

                          <td>
                            <strong>
                              {order.customer?.name || "Customer"}
                            </strong>
                            <small>
                              {order.customer?.email || "—"}
                            </small>
                          </td>

                          <td>{dateLabel(order.createdAt)}</td>
                          <td>{money(order.total)}</td>

                          <td>
                            <StatusPill status={order.status} />
                          </td>

                          <td>
                            <button
                              className="gm-secondary-btn gm-view-btn"
                              onClick={() =>
                                setSelectedOrder(order)
                              }
                            >
                              <Eye size={15} /> View
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          
        )}

{section === "coupons" && (
  <section className="gm-panel gm-page-panel">
    <div className="gm-panel-heading">
      <div>
        <span className="gm-eyebrow">DISCOUNTS & OFFERS</span>
        <h2>Coupon management</h2>
        <p>Create and manage GlowMatch discount coupons.</p>
      </div>

      <button className="gm-primary-btn" onClick={openAddCoupon}>
        <Plus size={16} /> Add Coupon
      </button>
    </div>

    <div className="gm-toolbar">
      <button className="gm-secondary-btn" onClick={loadCoupons}>
        <RefreshCw size={15} /> Refresh
      </button>
    </div>

    {couponLoading ? (
      <Loading />
    ) : coupons.length === 0 ? (
      <EmptyState text="No coupons created yet." />
    ) : (
      <div className="gm-table-wrap">
        <table className="gm-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>Minimum Order</th>
              <th>Usage</th>
              <th>Expiry</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {coupons.map((coupon) => (
              <tr key={coupon._id}>
                <td><strong>{coupon.code}</strong></td>

                <td>
                  {coupon.discountType === "percentage"
                    ? `${coupon.discountValue}%`
                    : money(coupon.discountValue)}
                </td>

                <td>{money(coupon.minOrderAmount)}</td>

                <td>
                  {coupon.usedCount || 0} / {coupon.usageLimit ?? "Unlimited"}
                </td>

                <td>
                  {new Date(coupon.expiresAt).toLocaleDateString("en-IN")}
                </td>

                <td>
                  <span className="gm-count-pill">
                    {coupon.isActive ? "Active" : "Inactive"}
                  </span>
                </td>

                <td>
                  <div className="gm-row-actions">
                    <button
                      className="gm-icon-btn"
                      onClick={() => openEditCoupon(coupon)}
                      title="Edit coupon"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      className="gm-icon-btn gm-danger-icon"
                      onClick={() => deleteCoupon(coupon)}
                      title="Delete coupon"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
)}


        {section === "reviews" && (
  <section className="gm-panel gm-page-panel">
    <div className="gm-panel-heading">
      <div>
        <span className="gm-eyebrow">CUSTOMER FEEDBACK</span>
        <h2>
          Review management{" "}
          <span className="gm-count-pill">{reviews.length}</span>
        </h2>
        <p>Review customer feedback and manage published ratings.</p>
      </div>

      <button
        className="gm-secondary-btn"
        onClick={loadReviews}
      >
        <RefreshCw size={15} /> Refresh
      </button>
    </div>

    <div className="gm-toolbar">
      <select
        value={reviewFilter}
        onChange={(event) => setReviewFilter(event.target.value)}
      >
        <option value="Pending">Pending</option>
        <option value="Approved">Approved</option>
        <option value="Rejected">Rejected</option>
        <option value="All">All reviews</option>
      </select>
    </div>

    {reviewsLoading ? (
      <Loading />
    ) : reviews.filter(
        (review) =>
          reviewFilter === "All" || review.status === reviewFilter
      ).length === 0 ? (
      <EmptyState text="No reviews found in this category." />
    ) : (
      <div className="gm-table-wrap">
        <table className="gm-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Product</th>
              <th>Rating</th>
              <th>Comment</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {reviews
              .filter(
                (review) =>
                  reviewFilter === "All" ||
                  review.status === reviewFilter
              )
              .map((review) => (
                <tr key={review._id}>
                  <td>
                    <strong>
                      {review.customer?.name || "Customer"}
                    </strong>
                    <small>{review.customer?.email || "—"}</small>
                  </td>

                  <td>{review.product?.name || "Product"}</td>

                  <td>
                    <span style={{ color: "#d99b32" }}>
                      {"★".repeat(review.rating)}
                    </span>
                    {" "}
                    {review.rating}/5
                  </td>

                  <td>
                    <strong>{review.title || "Customer review"}</strong>
                    <small>{review.comment}</small>
                  </td>

                  <td>
                    <StatusPill status={review.status} />
                  </td>

                  <td>
                    <div className="gm-row-actions">
                      {review.status !== "Approved" && (
                        <button
                          className="gm-secondary-btn"
                          onClick={() =>
                            updateReviewStatus(review._id, "Approved")
                          }
                        >
                          Approve
                        </button>
                      )}

                      {review.status !== "Rejected" && (
                        <button
                          className="gm-icon-btn gm-danger-icon"
                          title="Reject review"
                          aria-label="Reject review"
                          onClick={() =>
                            updateReviewStatus(review._id, "Rejected")
                          }
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
)}

        <footer className="gm-admin-footer">
          © {new Date().getFullYear()} GlowMatch · Admin Studio
          <span>Made for your beauty business ✦</span>
        </footer>
      </main>

      {couponModal && (
        <div
          className="gm-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setCouponModal(false);
            }
          }}
        >
          <section
            className="gm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gm-coupon-modal-title"
          >
            <div className="gm-modal-heading">
              <div>
                <span className="gm-eyebrow">DISCOUNTS & OFFERS</span>
                <h2 id="gm-coupon-modal-title">
                  {editingCoupon ? "Edit coupon" : "Create coupon"}
                </h2>
              </div>
              <button
                type="button"
                className="gm-icon-btn"
                onClick={() => setCouponModal(false)}
                aria-label="Close coupon form"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveCoupon} className="gm-product-form">
              <label>
                Coupon code *
                <input
                  value={couponForm.code}
                  disabled={Boolean(editingCoupon)}
                  onChange={(event) =>
                    setCouponForm({ ...couponForm, code: event.target.value })
                  }
                  placeholder="Example: GLOW20"
                  required
                  maxLength={30}
                />
              </label>

              <label>
                Description
                <input
                  value={couponForm.description}
                  onChange={(event) =>
                    setCouponForm({ ...couponForm, description: event.target.value })
                  }
                  placeholder="Discount description"
                />
              </label>

              <div className="gm-form-two">
                <label>
                  Discount type *
                  <select
                    value={couponForm.discountType}
                    onChange={(event) =>
                      setCouponForm({ ...couponForm, discountType: event.target.value })
                    }
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed amount (₹)</option>
                  </select>
                </label>

                <label>
                  Discount value *
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={couponForm.discountValue}
                    onChange={(event) =>
                      setCouponForm({ ...couponForm, discountValue: event.target.value })
                    }
                    required
                  />
                </label>
              </div>

              <div className="gm-form-two">
                <label>
                  Minimum order amount (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={couponForm.minOrderAmount}
                    onChange={(event) =>
                      setCouponForm({ ...couponForm, minOrderAmount: event.target.value })
                    }
                  />
                </label>

                <label>
                  Maximum discount (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={couponForm.maxDiscount}
                    onChange={(event) =>
                      setCouponForm({ ...couponForm, maxDiscount: event.target.value })
                    }
                    placeholder="No limit"
                  />
                </label>
              </div>

              <div className="gm-form-two">
                <label>
                  Usage limit
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={couponForm.usageLimit}
                    onChange={(event) =>
                      setCouponForm({ ...couponForm, usageLimit: event.target.value })
                    }
                    placeholder="Unlimited"
                  />
                </label>

                <label>
                  Expiry date *
                  <input
                    type="date"
                    min={new Date().toLocaleDateString("en-CA")}
                    value={couponForm.expiresAt}
                    onChange={(event) =>
                      setCouponForm({ ...couponForm, expiresAt: event.target.value })
                    }
                    required
                  />
                </label>
              </div>

              <label className="gm-checkbox-label">
                <input
                  type="checkbox"
                  checked={Boolean(couponForm.isActive)}
                  onChange={(event) =>
                    setCouponForm({ ...couponForm, isActive: event.target.checked })
                  }
                />
                Active coupon
              </label>

              <div className="gm-modal-actions">
                <button
                  type="button"
                  className="gm-secondary-btn"
                  onClick={() => setCouponModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="gm-primary-btn"
                  disabled={couponSaving}
                >
                  {couponSaving ? "Saving..." : editingCoupon ? "Save changes" : "Create coupon"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {productModal && (
        <div
          className="gm-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setProductModal(false);
            }
          }}
        >
          <section
            className="gm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gm-product-modal-title"
          >
            <div className="gm-modal-heading">
              <div>
                <span className="gm-eyebrow">CATALOGUE</span>
                <h2 id="gm-product-modal-title">
                  {editingProduct ? "Edit product" : "Add a product"}
                </h2>
              </div>

              <button
                className="gm-icon-btn"
                onClick={() => setProductModal(false)}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveProduct} className="gm-product-form">
              <label>
                Product name *
                <input
                  name="name"
                  value={productForm.name}
                  onChange={changeProductField}
                  required
                  maxLength={120}
                />
              </label>

              <div className="gm-form-two">
                <label>
                  Brand
                  <input
                    name="brand"
                    value={productForm.brand}
                    onChange={changeProductField}
                  />
                </label>

                <label>
                  Category *
                  <select
                    name="category"
                    value={productForm.category}
                    onChange={changeProductField}
                    required
                  >
                    {[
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
                    ].map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                Description
                <textarea
                  name="description"
                  value={productForm.description}
                  onChange={changeProductField}
                  rows="3"
                />
              </label>

              <label>
  Image URL
  <input
    name="image"
    type="url"
    value={productForm.image}
    onChange={changeProductField}
    placeholder="https://..."
  />
</label>

{productForm.image.trim() && (
  <div className="gm-image-preview">
    {imagePreviewFailed ? (
      <p className="gm-image-preview-error">
        Image could not be loaded. Check the URL and try again.
      </p>
    ) : (
      <>
        <span className="gm-image-preview-label">
          IMAGE PREVIEW
        </span>

        <img
          src={productForm.image.trim()}
          alt={productForm.name.trim() || "Product preview"}
          onError={() => setImagePreviewFailed(true)}
        />
      </>
    )}
  </div>
)}

              <div className="gm-form-three">
                <label>
                  Price (₹) *
                  <input
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.price}
                    onChange={changeProductField}
                    required
                  />
                </label>

                <label>
                  Rating (0–5)
                  <input
                    name="rating"
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={productForm.rating}
                    onChange={changeProductField}
                  />
                </label>

                <label>
                  Stock *
                  <input
                    name="stock"
                    type="number"
                    min="0"
                    step="1"
                    value={productForm.stock}
                    onChange={changeProductField}
                    required
                  />
                </label>
              </div>

              <div className="gm-modal-actions">
                <button
                  type="button"
                  className="gm-secondary-btn"
                  onClick={() => setProductModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="gm-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save changes"
                      : "Add product"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedOrder && (
        <div
          className="gm-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOrder(null);
            }
          }}
        >
          <section
            className="gm-modal gm-order-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gm-order-modal-title"
          >
            <div className="gm-modal-heading">
              <div>
                <span className="gm-eyebrow">ORDER DETAILS</span>
                <h2 id="gm-order-modal-title">
                  {selectedOrder.orderNumber || selectedOrder._id}
                </h2>
              </div>

              <button
                className="gm-icon-btn"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <div className="gm-order-customer">
              <strong>
                {selectedOrder.customer?.name || "Customer"}
              </strong>
              <span>{selectedOrder.customer?.email}</span>
              <span>{selectedOrder.customer?.phone}</span>
              <span>
                {[
                  selectedOrder.customer?.address,
                  selectedOrder.customer?.city,
                  selectedOrder.customer?.state,
                  selectedOrder.customer?.postalCode,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </div>

            <h3>Items</h3>

            <div className="gm-order-lines">
              {(selectedOrder.items || []).map((item, index) => (
                <div
                  key={`${item.productId || item._id || item.name}-${index}`}
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <strong>
                    {money(
                      (Number(item.price) || 0) *
                        (Number(item.quantity) || 1)
                    )}
                  </strong>
                </div>
              ))}
            </div>

            <div className="gm-order-total">
              <span>Total</span>
              <strong>{money(selectedOrder.total)}</strong>
            </div>

            <label className="gm-status-select-label">
              Update status
              <select
                value={selectedOrder.status || "Pending"}
                onChange={(event) =>
                  updateOrderStatus(
                    selectedOrder._id,
                    event.target.value
                  )
                }
              >
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>

            <h3>Shipping details</h3>

            <form onSubmit={saveShippingDetails} className="gm-product-form">
              <div className="gm-form-two">
                <label>
                  Courier name
                  <input
                    type="text"
                    value={shippingForm.courierName}
                    onChange={(event) =>
                      setShippingForm((current) => ({
                        ...current,
                        courierName: event.target.value,
                      }))
                    }
                    placeholder="e.g. Blue Dart"
                    maxLength={100}
                  />
                </label>

                <label>
                  Tracking number
                  <input
                    type="text"
                    value={shippingForm.trackingNumber}
                    onChange={(event) =>
                      setShippingForm((current) => ({
                        ...current,
                        trackingNumber: event.target.value,
                      }))
                    }
                    placeholder="Enter tracking number"
                    maxLength={100}
                  />
                </label>
              </div>

              <label>
                Tracking URL
                <input
                  type="url"
                  value={shippingForm.trackingUrl}
                  onChange={(event) =>
                    setShippingForm((current) => ({
                      ...current,
                      trackingUrl: event.target.value,
                    }))
                  }
                  placeholder="https://courier-website.com/track"
                  maxLength={500}
                />
              </label>

              <label>
                Estimated delivery date
                <input
                  type="date"
                  value={shippingForm.estimatedDeliveryDate}
                  onChange={(event) =>
                    setShippingForm((current) => ({
                      ...current,
                      estimatedDeliveryDate: event.target.value,
                    }))
                  }
                />
              </label>

              <div className="gm-modal-actions">
                <button
                  type="button"
                  className="gm-secondary-btn"
                  onClick={() => setSelectedOrder(null)}
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="gm-primary-btn"
                  disabled={savingShipping || selectedOrder.status === "Cancelled"}
                >
                  {savingShipping ? "Saving..." : "Save shipping details"}
                </button>
              </div>
              {selectedOrder.status === "Cancelled" && (
                <small>Shipping details cannot be changed for a cancelled order.</small>
              )}
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, note }) {
  return (
    <article className="gm-stat-card">
      <div className="gm-stat-top">
        <span>{label}</span>
        <span className="gm-stat-icon">
          <Icon size={18} />
        </span>
      </div>
      <strong className="gm-stat-value">{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function ProductThumb({ product }) {
  return product.image ? (
    <img
      className="gm-product-thumb"
      src={product.image}
      alt=""
      onError={(event) => {
        event.currentTarget.style.display = "none";
      }}
    />
  ) : (
    <div className="gm-product-thumb gm-thumb-placeholder">✦</div>
  );
}

function StatusPill({ status = "Pending" }) {
  return (
    <span
      className={`gm-status-pill gm-status-${String(status).toLowerCase()}`}
    >
      {status}
    </span>
  );
}

function EmptyState({ text }) {
  return (
    <div className="gm-empty-state">
      <span>✦</span>
      <p>{text}</p>
    </div>
  );
}

function Loading() {
  return <div className="gm-loading">Loading your store data…</div>;
}

function dateLabel(value) {
  return value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
}
