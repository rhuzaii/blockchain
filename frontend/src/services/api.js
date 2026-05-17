import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:8000",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Trigger one simulation cycle for all 5 sensors.
 * @returns {Promise<{simulated: number, results: Array}>}
 */
export const simulateSensors = async () => {
  const response = await api.get("/api/simulate");
  return response.data;
};

/**
 * Fetch dashboard summary statistics.
 * @returns {Promise<{total_readings, anomaly_count, untrusted_count, active_sensors, recent_alerts, blockchain_available}>}
 */
export const getDashboard = async () => {
  const response = await api.get("/api/dashboard");
  return response.data;
};

/**
 * Fetch all stored sensor readings.
 * @returns {Promise<{count: number, readings: Array}>}
 */
export const getReadings = async () => {
  const response = await api.get("/api/readings");
  return response.data;
};

/**
 * Submit a single sensor reading through the pipeline.
 * @param {Object} data - SensorData payload
 * @returns {Promise<ProcessingResult>}
 */
export const submitSensor = async (data) => {
  const response = await api.post("/api/sensor/submit", data);
  return response.data;
};

export default api;
