import Cart from "./pages/Cart.jsx";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";
import AdminLogin from "./pages/admin/AdminLogin.jsx";
import ProtectedAdminRoute from "./pages/admin/ProtectedAdminRoute.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import App from "./App.jsx";
import ProductDetails from "./pages/ProductDetails.jsx";
import "./index.css";
import Checkout from "./pages/Checkout.jsx";
import Wishlist from "./pages/Wishlist";
import CustomerRegister from "./pages/CustomerRegister";
import CustomerLogin from "./pages/CustomerLogin";
import CustomerAccount from "./pages/CustomerAccount";
import MyOrders from "./pages/MyOrders.jsx";
import BeautyProfile from "./pages/BeautyProfile.jsx";
import Recommendations from "./pages/Recommendations";
import MakeupKit from "./pages/MakeupKit";
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        
<Route path="/admin/login" element={<AdminLogin />} />

<Route element={<ProtectedAdminRoute />}>
  <Route path="/admin" element={<AdminDashboard />} />
</Route>
<Route path="/wishlist" element={<Wishlist />} />
<Route path="/register" element={<CustomerRegister />} />
<Route path="/login" element={<CustomerLogin />} />
<Route path="/account" element={<CustomerAccount />} />
<Route path="/my-orders" element={<MyOrders />} />
<Route
  path="/beauty-profile"
  element={<BeautyProfile />}
/>
<Route
  path="/recommendations"
  element={<Recommendations />}
/>
<Route path="/makeup-kit" element={<MakeupKit />} />
      </Routes>
      
    </BrowserRouter>
  </StrictMode>
);
