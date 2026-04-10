import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";

const COLORS = {
  card: "#0f2040",
  cardBorder: "#1a3a5c",
  text: "#e0e6ef",
  muted: "#8899aa",
  danger: "#ff4757",
  success: "#2ed573",
  warning: "#ffa502",
  primary: "#00d4ff",
};

const styles = {
  container: {
    padding: "24px",
  },
  title: {
    fontSize: "18px",
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: "16px",
  },
  mapWrapper: {
    borderRadius: "12px",
    overflow: "hidden",
    border: `1px solid ${COLORS.cardBorder}`,
    height: "500px",
  },
  legend: {
    display: "flex",
    gap: "20px",
    marginTop: "12px",
    fontSize: "12px",
    color: COLORS.muted,
    alignItems: "center",
  },
  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },
  legendDot: {
    width: "12px",
    height: "12px",
    borderRadius: "50%",
    flexShrink: 0,
  },
  popup: {
    minWidth: "180px",
  },
  popupTitle: {
    fontWeight: "700",
    marginBottom: "6px",
    color: "#0a1628",
    fontSize: "14px",
  },
  popupRow: {
    fontSize: "12px",
    color: "#333",
    marginBottom: "3px",
    display: "flex",
    justifyContent: "space-between",
  },
  emptyState: {
    color: COLORS.muted,
    textAlign: "center",
    padding: "60px 20px",
    fontSize: "14px",
    background: COLORS.card,
    borderRadius: "12px",
    border: `1px solid ${COLORS.cardBorder}`,
  },
};

// Map readings list to sensor positions (last seen position per sensor)
function buildSensorPositions(readings) {
  const map = {};
  readings.forEach((r) => {
    const sid = r.sensorId || r.sensor_id;
    if (!sid) return;
    // Use ipfsCid as a proxy — in real data lat/lng come from IPFS payload
    // We'll use a deterministic pseudo-position based on sensor ID for demo
    map[sid] = {
      sensorId: sid,
      isAnomaly: r.isAnomaly || r.is_anomaly || false,
      isTrusted: r.hasOwnProperty("isTrusted") ? r.isTrusted : r.hasOwnProperty("is_trusted") ? r.is_trusted : true,
      ipfsCid: r.ipfsCid || r.ipfs_cid || "",
      timestamp: r.timestamp,
      txHash: r.txHash || r.tx_hash || "",
    };
  });
  return Object.values(map);
}

// Deterministic pseudo-coordinates for demo sensors
const DEMO_POSITIONS = {
  S001: [30.0, -40.0],
  S002: [-10.0, -120.0],
  S003: [5.0, 70.0],
  S004: [70.0, 20.0],
  S005: [-55.0, -30.0],
};

function getPosition(sensorId) {
  if (DEMO_POSITIONS[sensorId]) return DEMO_POSITIONS[sensorId];
  // Fallback: hash sensor ID to a rough ocean position
  let hash = 0;
  for (let i = 0; i < sensorId.length; i++) {
    hash = (hash * 31 + sensorId.charCodeAt(i)) % 1000;
  }
  const lat = ((hash % 140) - 70);
  const lon = (((hash * 7) % 360) - 180);
  return [lat, lon];
}

function SensorMap({ data, readings }) {
  const [sensors, setSensors] = useState([]);

  useEffect(() => {
    const allReadings = readings || data?.recent_alerts || [];
    setSensors(buildSensorPositions(allReadings));
  }, [data, readings]);

  return (
    <div style={styles.container}>
      <div style={styles.title}>Live Sensor Map</div>

      {sensors.length === 0 ? (
        <div style={styles.emptyState}>
          No sensor positions available. Run a simulation to populate the map.
        </div>
      ) : (
        <>
          <div style={styles.mapWrapper}>
            <MapContainer
              center={[20, 0]}
              zoom={2}
              style={{ height: "100%", width: "100%", background: "#0d1f3a" }}
              zoomControl={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {sensors.map((sensor) => {
                const pos = getPosition(sensor.sensorId);
                const isAlert = sensor.isAnomaly || !sensor.isTrusted;
                const color = isAlert ? COLORS.danger : COLORS.success;
                const fillOpacity = isAlert ? 0.8 : 0.6;

                return (
                  <CircleMarker
                    key={sensor.sensorId}
                    center={pos}
                    radius={isAlert ? 14 : 10}
                    pathOptions={{
                      fillColor: color,
                      color: color,
                      weight: 2,
                      fillOpacity,
                    }}
                  >
                    <Popup>
                      <div style={styles.popup}>
                        <div style={styles.popupTitle}>{sensor.sensorId}</div>
                        <div style={styles.popupRow}>
                          <span>Status:</span>
                          <span style={{ color: isAlert ? "#cc0000" : "#006600", fontWeight: 600 }}>
                            {isAlert ? "ALERT" : "Normal"}
                          </span>
                        </div>
                        <div style={styles.popupRow}>
                          <span>Anomaly:</span>
                          <span>{sensor.isAnomaly ? "Yes" : "No"}</span>
                        </div>
                        <div style={styles.popupRow}>
                          <span>Trusted:</span>
                          <span>{sensor.isTrusted ? "Yes" : "No"}</span>
                        </div>
                        {sensor.ipfsCid && (
                          <div style={{ ...styles.popupRow, fontSize: "10px", wordBreak: "break-all" }}>
                            <span>IPFS: {sensor.ipfsCid.slice(0, 20)}...</span>
                          </div>
                        )}
                        <div style={styles.popupRow}>
                          <span>Coords:</span>
                          <span>{pos[0].toFixed(2)}, {pos[1].toFixed(2)}</span>
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          </div>

          <div style={styles.legend}>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendDot, background: COLORS.success }} />
              <span>Normal reading</span>
            </div>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendDot, background: COLORS.danger }} />
              <span>Alert (anomaly or untrusted)</span>
            </div>
            <span style={{ marginLeft: "auto" }}>
              {sensors.length} sensor{sensors.length !== 1 ? "s" : ""} tracked
            </span>
          </div>
        </>
      )}
    </div>
  );
}

export default SensorMap;
