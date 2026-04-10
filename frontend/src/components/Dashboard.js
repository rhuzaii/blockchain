import React from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const COLORS = {
  bg: "#0a1628",
  card: "#0f2040",
  cardBorder: "#1a3a5c",
  primary: "#00d4ff",
  danger: "#ff4757",
  warning: "#ffa502",
  success: "#2ed573",
  text: "#e0e6ef",
  muted: "#8899aa",
};

const styles = {
  container: {
    padding: "24px",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "16px",
    marginBottom: "32px",
  },
  statCard: {
    background: COLORS.card,
    border: `1px solid ${COLORS.cardBorder}`,
    borderRadius: "12px",
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  statLabel: {
    fontSize: "12px",
    fontWeight: "600",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: COLORS.muted,
  },
  statValue: {
    fontSize: "36px",
    fontWeight: "700",
    lineHeight: 1,
  },
  statSub: {
    fontSize: "12px",
    color: COLORS.muted,
  },
  chartsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
    gap: "24px",
  },
  chartCard: {
    background: COLORS.card,
    border: `1px solid ${COLORS.cardBorder}`,
    borderRadius: "12px",
    padding: "20px",
  },
  chartTitle: {
    fontSize: "14px",
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: "16px",
    letterSpacing: "0.04em",
  },
};

function StatCard({ label, value, sub, color }) {
  return (
    <div style={styles.statCard}>
      <span style={styles.statLabel}>{label}</span>
      <span style={{ ...styles.statValue, color: color || COLORS.primary }}>
        {value}
      </span>
      {sub && <span style={styles.statSub}>{sub}</span>}
    </div>
  );
}

function Dashboard({ data }) {
  if (!data) {
    return (
      <div style={{ ...styles.container, color: COLORS.muted, textAlign: "center", paddingTop: "60px" }}>
        No dashboard data available. Make sure the backend is running and click Simulate.
      </div>
    );
  }

  const {
    total_readings = 0,
    anomaly_count = 0,
    untrusted_count = 0,
    active_sensors = 0,
    recent_alerts = [],
  } = data;

  // Build pollution trend from recent alerts + readings
  const pollutionTrend = recent_alerts.slice(-10).map((r, i) => ({
    name: `R${i + 1}`,
    anomalies: r.isAnomaly ? 1 : 0,
    untrusted: r.isTrusted ? 0 : 1,
  }));

  // Sensor comparison: count readings per sensor from recent_alerts
  const sensorMap = {};
  recent_alerts.forEach((r) => {
    const sid = r.sensorId || "Unknown";
    if (!sensorMap[sid]) sensorMap[sid] = { sensor: sid, alerts: 0, total: 0 };
    sensorMap[sid].alerts += r.isAnomaly || !r.isTrusted ? 1 : 0;
    sensorMap[sid].total += 1;
  });
  const sensorBarData = Object.values(sensorMap);

  return (
    <div style={styles.container}>
      <div style={styles.statsGrid}>
        <StatCard
          label="Total Readings"
          value={total_readings}
          sub="All time stored on chain"
          color={COLORS.primary}
        />
        <StatCard
          label="Anomalies Detected"
          value={anomaly_count}
          sub={`${total_readings > 0 ? ((anomaly_count / total_readings) * 100).toFixed(1) : 0}% of readings`}
          color={COLORS.danger}
        />
        <StatCard
          label="Untrusted Sensors"
          value={untrusted_count}
          sub="Failed trust verification"
          color={COLORS.warning}
        />
        <StatCard
          label="Active Sensors"
          value={active_sensors}
          sub="Unique sensor IDs seen"
          color={COLORS.success}
        />
      </div>

      <div style={styles.chartsGrid}>
        <div style={styles.chartCard}>
          <div style={styles.chartTitle}>Alert Trend (Recent Readings)</div>
          {pollutionTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={pollutionTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.cardBorder} />
                <XAxis dataKey="name" stroke={COLORS.muted} tick={{ fontSize: 11 }} />
                <YAxis stroke={COLORS.muted} tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: COLORS.card, border: `1px solid ${COLORS.cardBorder}`, color: COLORS.text }}
                />
                <Legend wrapperStyle={{ fontSize: 12, color: COLORS.muted }} />
                <Line type="monotone" dataKey="anomalies" stroke={COLORS.danger} strokeWidth={2} dot={false} name="Anomalies" />
                <Line type="monotone" dataKey="untrusted" stroke={COLORS.warning} strokeWidth={2} dot={false} name="Untrusted" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ color: COLORS.muted, textAlign: "center", padding: "40px 0", fontSize: "13px" }}>
              No alert data yet. Run a simulation to populate charts.
            </div>
          )}
        </div>

        <div style={styles.chartCard}>
          <div style={styles.chartTitle}>Alerts by Sensor</div>
          {sensorBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={sensorBarData}>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.cardBorder} />
                <XAxis dataKey="sensor" stroke={COLORS.muted} tick={{ fontSize: 11 }} />
                <YAxis stroke={COLORS.muted} tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: COLORS.card, border: `1px solid ${COLORS.cardBorder}`, color: COLORS.text }}
                />
                <Legend wrapperStyle={{ fontSize: 12, color: COLORS.muted }} />
                <Bar dataKey="alerts" fill={COLORS.danger} name="Alerts" radius={[4, 4, 0, 0]} />
                <Bar dataKey="total" fill={COLORS.primary} name="Total" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ color: COLORS.muted, textAlign: "center", padding: "40px 0", fontSize: "13px" }}>
              No sensor data yet. Run a simulation to populate charts.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
