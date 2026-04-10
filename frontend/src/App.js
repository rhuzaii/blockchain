import React, { useState, useEffect, useCallback } from "react";
import Dashboard from "./components/Dashboard";
import AlertsPanel from "./components/AlertsPanel";
import SensorMap from "./components/SensorMap";
import DataChart from "./components/DataChart";
import { getDashboard, getReadings, simulateSensors } from "./services/api";

const COLORS = {
  bg: "#0a1628",
  header: "#07101f",
  headerBorder: "#1a3a5c",
  card: "#0f2040",
  cardBorder: "#1a3a5c",
  primary: "#00d4ff",
  primaryHover: "#00b8d9",
  danger: "#ff4757",
  text: "#e0e6ef",
  muted: "#8899aa",
  tabActive: "#00d4ff",
  tabInactive: "#8899aa",
};

const TABS = ["Dashboard", "Sensor Map", "Alerts"];

const styles = {
  app: {
    minHeight: "100vh",
    background: COLORS.bg,
    color: COLORS.text,
  },
  header: {
    background: COLORS.header,
    borderBottom: `1px solid ${COLORS.headerBorder}`,
    padding: "0 24px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: "64px",
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  logo: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  logoIcon: {
    width: "36px",
    height: "36px",
    background: `linear-gradient(135deg, ${COLORS.primary}, #0066cc)`,
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "18px",
    fontWeight: "900",
    color: "#fff",
    letterSpacing: "-1px",
  },
  logoText: {
    fontSize: "20px",
    fontWeight: "800",
    color: COLORS.primary,
    letterSpacing: "0.04em",
  },
  logoSub: {
    fontSize: "11px",
    color: COLORS.muted,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  statusDot: (available) => ({
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    background: available ? COLORS.primary : COLORS.danger,
    boxShadow: available ? `0 0 6px ${COLORS.primary}` : "none",
  }),
  statusText: {
    fontSize: "12px",
    color: COLORS.muted,
  },
  simulateBtn: {
    background: `linear-gradient(135deg, ${COLORS.primary}, #0099cc)`,
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    padding: "8px 18px",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer",
    letterSpacing: "0.04em",
    transition: "opacity 0.15s",
  },
  tabBar: {
    background: COLORS.header,
    borderBottom: `1px solid ${COLORS.headerBorder}`,
    padding: "0 24px",
    display: "flex",
    gap: "4px",
  },
  tab: (active) => ({
    padding: "12px 20px",
    border: "none",
    background: "none",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: active ? "700" : "500",
    color: active ? COLORS.tabActive : COLORS.tabInactive,
    borderBottom: active ? `2px solid ${COLORS.tabActive}` : "2px solid transparent",
    transition: "color 0.15s",
    letterSpacing: "0.04em",
  }),
  main: {
    maxWidth: "1400px",
    margin: "0 auto",
  },
  loadingOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(10,22,40,0.85)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
    gap: "16px",
  },
  spinner: {
    width: "48px",
    height: "48px",
    border: `4px solid ${COLORS.cardBorder}`,
    borderTop: `4px solid ${COLORS.primary}`,
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  loadingText: {
    color: COLORS.primary,
    fontSize: "14px",
    fontWeight: "600",
    letterSpacing: "0.06em",
  },
  errorBanner: {
    background: "rgba(255,71,87,0.15)",
    border: `1px solid ${COLORS.danger}`,
    borderRadius: "8px",
    padding: "10px 20px",
    margin: "16px 24px 0",
    fontSize: "13px",
    color: COLORS.danger,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  refreshInfo: {
    fontSize: "11px",
    color: COLORS.muted,
    padding: "6px 24px",
    textAlign: "right",
  },
};

// Inject keyframes for spinner
const spinStyle = document.createElement("style");
spinStyle.textContent = `@keyframes spin { to { transform: rotate(360deg); } }`;
document.head.appendChild(spinStyle);

function App() {
  const [activeTab, setActiveTab] = useState(0);
  const [dashboardData, setDashboardData] = useState(null);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [dash, readingsResp] = await Promise.all([
        getDashboard(),
        getReadings(),
      ]);
      setDashboardData(dash);
      setReadings(readingsResp.readings || []);
      setError(null);
      setLastRefresh(new Date());
    } catch (err) {
      setError(
        "Cannot reach backend. Make sure the FastAPI server is running at http://localhost:8000"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      await simulateSensors();
      await fetchData();
    } catch (err) {
      setError("Simulation failed. Make sure the backend is running.");
    } finally {
      setSimulating(false);
    }
  };

  const blockchainAvailable = dashboardData?.blockchain_available ?? false;

  return (
    <div style={styles.app}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}>BL</div>
          <div>
            <div style={styles.logoText}>BioLedger</div>
            <div style={styles.logoSub}>Marine Biodiversity Tracker</div>
          </div>
        </div>
        <div style={styles.headerRight}>
          <div style={styles.statusDot(blockchainAvailable)} />
          <span style={styles.statusText}>
            {blockchainAvailable ? "Blockchain Connected" : "Mock Store (no node)"}
          </span>
          <button
            style={{
              ...styles.simulateBtn,
              opacity: simulating ? 0.6 : 1,
              cursor: simulating ? "not-allowed" : "pointer",
            }}
            onClick={handleSimulate}
            disabled={simulating}
          >
            {simulating ? "Simulating..." : "Run Simulation"}
          </button>
        </div>
      </header>

      {/* Tab bar */}
      <nav style={styles.tabBar}>
        {TABS.map((tab, i) => (
          <button
            key={tab}
            style={styles.tab(activeTab === i)}
            onClick={() => setActiveTab(i)}
          >
            {tab}
            {tab === "Alerts" && dashboardData?.anomaly_count > 0 && (
              <span
                style={{
                  marginLeft: "6px",
                  background: COLORS.danger,
                  color: "#fff",
                  borderRadius: "10px",
                  padding: "1px 7px",
                  fontSize: "10px",
                  fontWeight: 700,
                }}
              >
                {dashboardData.anomaly_count}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Error banner */}
      {error && (
        <div style={styles.errorBanner}>
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            style={{ background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: "16px" }}
          >
            x
          </button>
        </div>
      )}

      {/* Last refresh */}
      {lastRefresh && (
        <div style={styles.refreshInfo}>
          Last updated: {lastRefresh.toLocaleTimeString()} (auto-refreshes every 10s)
        </div>
      )}

      {/* Main content */}
      <main style={styles.main}>
        {loading ? (
          <div style={styles.loadingOverlay}>
            <div style={styles.spinner} />
            <div style={styles.loadingText}>Connecting to BioLedger...</div>
          </div>
        ) : (
          <>
            {activeTab === 0 && (
              <>
                <Dashboard data={dashboardData} />
                <DataChart readings={readings} />
              </>
            )}
            {activeTab === 1 && (
              <SensorMap data={dashboardData} readings={readings} />
            )}
            {activeTab === 2 && <AlertsPanel data={dashboardData} />}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
