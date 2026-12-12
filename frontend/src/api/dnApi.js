import axios from "axios";

const API_BASE = "http://127.0.0.1:8000";

export const getDeliveryNote = async (dnId) => {
  const response = await axios.get(`${API_BASE}/dn/${dnId}`);
  return response.data;
};
