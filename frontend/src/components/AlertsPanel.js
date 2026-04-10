import React from "react";

const COLORS = {
  bg: "#0a1628",
  card: "#0f2040",
  cardBorder: "#1a3a5c",
  primary: "#00d4ff",
  danger: "#ff4757",
  warning: "#ffa502",
  caution: "#ffdd59",
  success: "#2ed573",
  text: "#e0e6ef",
  muted: "#8899aa",
};

const styles = {
  container: {
    padding: "24px",
  },
  header: {
    fontSize: "18px",
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: "20px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  headerBadge: {
    background: COLORS.danger,
    color: "#fff",
    borderRadius: "12px",
    padding: "2px 10px",
    fontSize: "12px",
    fontWeight: "700",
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
  alertCard: {
    background: COLORS.card,
    borderRadius: "10px",
    padding: "16px 20px",
    marginBottom: "12px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "16px",
  },
  alertLeft: {
    flex: 1,
  },
  alertSensor: {
    fontSize: "15px",
    fontWeight: "700",
    color: COLORS.primary,
    marginBottom: "4px",
  },
  alertTimestamp: {
    fontSize: "11px",
    color: COLORS.muted,
    marginBottom: "6px",
    fontFamily: "monospace",
  },
  alertReason: {
    fontSize: "13px",
    color: COLORS.text,
    lineHeight: 1.5,
  },
  badge: {
    borderRadius: "8px",
    padding: "4px 12px",
    fontSize: "11px",
    fontWeight: "700",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    whiteSpace: "nowrap",
    flexShrink: 0,
  },
  ipfsRow: {
    marginTop: "8px",
    fontSize: "11px",
    color: COLORS.muted,
    fontFamily: "monospace",
    wordBreak: "break-all",
  },
};

function getSeverity(isAnomaly, isTrusted) {
  if (isAnomaly && !isTrusted) return "critical";
  if (isAnomaly) return "anomaly";
  return "untrusted";
}

function SeverityBadge({ severity }) {
  const configs = {
    critical: { label: "Critical", bg: COLORS.danger, color: "#fff" },
    anomaly: { label: "Anomaly", bg: COLORS.warning, color: "#000" },
    untrusted: { label: "Untrusted", bg: COLORS.caution, color: "#000" },
  };
  const cfg = configs[severity] || configs.anomaly;
  return (
    <span style={{ ...styles.badge, background: cfg.bg, color: cfg.color }}>
      {cfg.label}
    </span>
  );
}

function AlertCard({ reading }) {
  const isAnomaly = reading.isAnomaly || reading.is_anomaly || false;
  const isTrusted = reading.hasOwnProperty("isTrusted")
    ? reading.isTrusted
    : reading.hasOwnProperty("is_trusted")
    ? reading.is_trusted
    : true;
  const sensorId = reading.sensorId || reading.sensor_id || "Unknown";
  const severity = getSeverity(isAnomaly, isTrusted);

  const borderColor =
    severity === "critical"
      ? COLORS.danger
      : severity === "anomaly"
      ? COLORS.warning
      : COLORS.caution;

  const timestamp = reading.timestamp
    ? new Date(
        typeof reading.timestamp === "number"
          ? reading.timestamp * 1000
          : reading.timestamp
      ).toLocaleString()
    : "—";

  const reason = reading.reason || reading.anomaly_reason || (isAnomaly ? "Anomaly detected" : "Trust verification failed");
  const ipfsCid = reading.ipfsCid || reading.ipfs_cid || "";

  return (
    <div style={{ ...styles.alertCard, borderLeft: `4px solid ${borderColor}` }}>
      <div style={styles.alertLeft}>
        <div style={styles.alertSensor}>{sensorId}</div>
        <div style={styles.alertTimestamp}>{timestamp}</div>
        <div style={styles.alertReason}>{reason}</div>
        {ipfsCid && (
          <div style={styles.ipfsRow}>
            IPFS: {ipfsCid}
          </div>
        )}
      </div>
      <SeverityBadge severity={severity} />
    </div>
  );
}

function AlertsPanel({ data }) {
  const recentAlerts = data?.recent_alerts || [];
  const alertList = recentAlerts.filter(
    (r) =>
      r.isAnomaly ||
      r.is_anomaly ||
      r.isTrusted === false ||
      r.is_trusted === false
  );

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        Active Alerts
        {alertList.length > 0 && (
          <span style={styles.headerBadge}>{alertList.length}</span>
        )}
      </div>

      {alertList.length === 0 ? (
        <div style={styles.emptyState}>
          No active alerts. All sensors are reporting normal readings.
          <br />
          <span style={{ fontSize: "12px", marginTop: "8px", display: "block" }}>
            Run a simulation from the Dashboard to generate readings.
          </span>
        </div>
      ) : (
        <div>
          {alertList.map((reading, idx) => (
            <AlertCard key={reading.id || idx} reading={reading} />
          ))}
        </div>
      )}
    </div>
  );
}

export default AlertsPanel;
