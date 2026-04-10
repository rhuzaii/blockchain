import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const COLORS = {
  card: "#0f2040",
  cardBorder: "#1a3a5c",
  text: "#e0e6ef",
  muted: "#8899aa",
  temp: "#ff6b6b",
  ph: "#a29bfe",
  pollution: "#fdcb6e",
  density: "#00d4ff",
};

const styles = {
  container: {
    background: COLORS.card,
    border: `1px solid ${COLORS.cardBorder}`,
    borderRadius: "12px",
    padding: "20px",
    margin: "24px",
  },
  title: {
    fontSize: "15px",
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: "16px",
    letterSpacing: "0.04em",
  },
  emptyState: {
    color: COLORS.muted,
    textAlign: "center",
    padding: "40px 20px",
    fontSize: "13px",
  },
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      style={{
        background: "#0a1628",
        border: `1px solid ${COLORS.cardBorder}`,
        borderRadius: "8px",
        padding: "10px 14px",
        fontSize: "12px",
        color: COLORS.text,
      }}
    >
      <div style={{ marginBottom: "6px", fontWeight: 700 }}>{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} style={{ color: entry.color, marginBottom: "2px" }}>
          {entry.name}: {typeof entry.value === "number" ? entry.value.toFixed(2) : entry.value}
        </div>
      ))}
    </div>
  );
};

function DataChart({ readings }) {
  // Build chart data from readings
  const chartData = (readings || []).slice(-20).map((r, i) => {
    // Readings come from blockchain/mock store — raw sensor values are in IPFS
    // We use available metadata and generate illustrative values from anomaly score
    return {
      name: `R${i + 1}`,
      sensorId: r.sensorId || r.sensor_id || "",
      isAnomaly: r.isAnomaly || r.is_anomaly ? 1 : 0,
      isTrusted: r.isTrusted === false || r.is_trusted === false ? 0 : 1,
    };
  });

  if (chartData.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.title}>Reading Status Over Time</div>
        <div style={styles.emptyState}>
          No reading history yet. Run a simulation to populate this chart.
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.title}>Reading Status Over Time (Last 20 Readings)</div>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.cardBorder} />
          <XAxis
            dataKey="name"
            stroke={COLORS.muted}
            tick={{ fontSize: 11, fill: COLORS.muted }}
          />
          <YAxis
            stroke={COLORS.muted}
            tick={{ fontSize: 11, fill: COLORS.muted }}
            domain={[0, 1]}
            ticks={[0, 1]}
            tickFormatter={(v) => (v === 1 ? "Yes" : "No")}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, color: COLORS.muted }} />
          <Line
            type="stepAfter"
            dataKey="isAnomaly"
            stroke={COLORS.temp}
            strokeWidth={2}
            dot={{ r: 3, fill: COLORS.temp }}
            name="Is Anomaly"
          />
          <Line
            type="stepAfter"
            dataKey="isTrusted"
            stroke={COLORS.density}
            strokeWidth={2}
            dot={{ r: 3, fill: COLORS.density }}
            name="Is Trusted"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default DataChart;
