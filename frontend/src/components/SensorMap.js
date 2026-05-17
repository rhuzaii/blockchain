import React, { useEffect, useRef, useState } from "react";

const COLORS = {
  card: "#0f2040",
  cardBorder: "#1a3a5c",
  text: "#e0e6ef",
  muted: "#8899aa",
  danger: "#ff4757",
  success: "#2ed573",
  primary: "#00d4ff",
};

const DEMO_POSITIONS = {
  S001: [30.0, -40.0],
  S002: [-10.0, -120.0],
  S003: [5.0, 70.0],
  S004: [70.0, 20.0],
  S005: [-55.0, -30.0],
  FAKE_S99: [10.0, 45.0],
};

function getPosition(sensorId) {
  if (DEMO_POSITIONS[sensorId]) return DEMO_POSITIONS[sensorId];
  let hash = 0;
  for (let i = 0; i < sensorId.length; i++) {
    hash = (hash * 31 + sensorId.charCodeAt(i)) % 1000;
  }
  return [((hash % 140) - 70), (((hash * 7) % 360) - 180)];
}

function buildSensorList(readings) {
  const map = {};
  (readings || []).forEach((r) => {
    const sid = r.sensorId || r.sensor_id;
    if (!sid) return;
    map[sid] = {
      sensorId: sid,
      isAnomaly: r.isAnomaly || r.is_anomaly || false,
      isTrusted: r.isTrusted !== undefined ? r.isTrusted
        : r.is_trusted !== undefined ? r.is_trusted : true,
      ipfsCid: r.ipfsCid || r.ipfs_cid || "",
      txHash: r.txHash || r.tx_hash || "",
    };
  });
  return Object.values(map);
}

export default function SensorMap({ data, readings }) {
  const mapRef = useRef(null);
  const leafletMap = useRef(null);
  const markersRef = useRef([]);
  const [sensors, setSensors] = useState([]);

  // Build sensor list when data changes
  useEffect(() => {
    const allReadings = readings || data?.recent_alerts || [];
    setSensors(buildSensorList(allReadings));
  }, [data, readings]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapRef.current || leafletMap.current) return;
    const L = window.L;
    if (!L) return;

    const map = L.map(mapRef.current, {
      center: [20, 0],
      zoom: 2,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    leafletMap.current = map;

    return () => {
      map.remove();
      leafletMap.current = null;
    };
  }, []);

  // Update markers when sensors change
  useEffect(() => {
    const L = window.L;
    if (!L || !leafletMap.current) return;

    // Remove old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    sensors.forEach((sensor) => {
      const pos = getPosition(sensor.sensorId);
      const isAlert = sensor.isAnomaly || !sensor.isTrusted;
      const color = isAlert ? "#ff4757" : "#2ed573";

      const circle = L.circleMarker(pos, {
        radius: isAlert ? 14 : 10,
        fillColor: color,
        color: "#ffffff",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.85,
      });

      circle.bindPopup(`
        <div style="min-width:160px; font-family:sans-serif;">
          <div style="font-weight:700; font-size:14px; margin-bottom:6px; color:#0a1628;">
            ${sensor.sensorId}
          </div>
          <div style="font-size:12px; color:#333; margin-bottom:3px;">
            Status: <strong style="color:${isAlert ? "#cc0000" : "#006600"}">
              ${isAlert ? "⚠ ALERT" : "✓ Normal"}
            </strong>
          </div>
          <div style="font-size:12px; color:#333; margin-bottom:3px;">
            Anomaly: <strong>${sensor.isAnomaly ? "Yes" : "No"}</strong>
          </div>
          <div style="font-size:12px; color:#333; margin-bottom:3px;">
            Trusted: <strong>${sensor.isTrusted ? "Yes" : "No"}</strong>
          </div>
          ${sensor.ipfsCid ? `
          <div style="font-size:10px; color:#666; margin-top:4px; word-break:break-all;">
            IPFS: ${sensor.ipfsCid.slice(0, 20)}...
          </div>` : ""}
        </div>
      `);

      circle.addTo(leafletMap.current);
      markersRef.current.push(circle);
    });
  }, [sensors]);

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ fontSize: "18px", fontWeight: 700, color: COLORS.text, marginBottom: "16px" }}>
        Live Sensor Map
      </div>

      <div style={{
        borderRadius: "12px",
        overflow: "hidden",
        border: `1px solid ${COLORS.cardBorder}`,
        height: "500px",
      }}>
        <div ref={mapRef} style={{ height: "100%", width: "100%" }} />
      </div>

      {sensors.length === 0 && (
        <div style={{
          color: COLORS.muted, textAlign: "center", marginTop: "12px", fontSize: "13px"
        }}>
          No sensors yet — run a simulation to populate the map
        </div>
      )}

      <div style={{
        display: "flex", gap: "20px", marginTop: "12px",
        fontSize: "12px", color: COLORS.muted, alignItems: "center"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: 12, height: 12, borderRadius: "50%", background: COLORS.success }} />
          <span>Normal</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: 12, height: 12, borderRadius: "50%", background: COLORS.danger }} />
          <span>Alert (anomaly / untrusted)</span>
        </div>
        <span style={{ marginLeft: "auto" }}>
          {sensors.length} sensor{sensors.length !== 1 ? "s" : ""} tracked
        </span>
      </div>
    </div>
  );
}
