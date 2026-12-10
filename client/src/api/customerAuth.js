
import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const customerAuthApi = axios.create({
  baseURL: `${API_BASE_URL}/api/customer-auth`,
  headers: {
    "Content-Type": "application/json",
  },
});

export const getCustomerToken = () =>
  localStorage.getItem("glowmatch-customer-token");

export const saveCustomerToken = (token) => {
  localStorage.setItem("glowmatch-customer-token", token);
};

export const clearCustomerToken = () => {
  localStorage.removeItem("glowmatch-customer-token");
};

export const registerCustomer = (customerData) =>
  customerAuthApi.post("/register", customerData);

export const loginCustomer = (credentials) =>
  customerAuthApi.post("/login", credentials);

export const getCustomerProfile = () =>
  customerAuthApi.get("/me", {
    headers: {
      Authorization: `Bearer ${getCustomerToken() || ""}`,
    },
  });

export default customerAuthApi;
