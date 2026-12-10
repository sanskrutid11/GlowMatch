import axios from "axios";

const API = "http://localhost:5000/api/customer-orders";

export async function getMyOrders() {
  const token = localStorage.getItem("glowmatch-customer-token");

  if (!token) {
    throw new Error("Please log in to view your orders.");
  }

  const response = await axios.get(`${API}/my-orders`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data.orders || [];
}