# BioLedger — Blockchain-based Marine Biodiversity Tracking

BioLedger is a tamper-proof marine biodiversity monitoring system that combines
IoT sensor simulation, AI-powered anomaly detection, trust verification, IPFS
content addressing, and Ethereum smart contracts to create an end-to-end
transparent data pipeline.

---

## Architecture

```
                     ┌─────────────────────────────────────────────────────────┐
                     │                   BioLedger System                       │
                     └─────────────────────────────────────────────────────────┘

 ┌──────────────┐    ┌──────────────────────────────────────────────────────┐
 │   Frontend   │    │                   FastAPI Backend                    │
 │  React + Map │◄───│                                                      │
 │  (port 3000) │    │  ┌─────────┐  ┌──────────┐  ┌────────┐  ┌────────┐ │
 └──────────────┘    │  │Simulator│  │  Trust   │  │  AI    │  │  IPFS  │ │
                     │  │(IoT sim)│→ │  Layer   │→ │Module  │→ │Module  │ │
                     │  └─────────┘  └──────────┘  └────────┘  └────┬───┘ │
                     │                                               │     │
                     │  ┌────────────────────────────────────────┐  │     │
                     │  │         Blockchain Module               │◄─┘     │
                     │  │   (web3.py → Hardhat / Mock store)     │        │
                     └──┴────────────────────────────────────────┴────────┘
                                              │
                              ┌───────────────▼────────────────┐
                              │     Ethereum Node (Hardhat)     │
                              │          port 8545              │
                              │                                 │
                              │   ┌───────────────────────┐    │
                              │   │   BioLedger.sol        │    │
                              │   │  - storeData()         │    │
                              │   │  - getReading()        │    │
                              │   │  - detectViolation()   │    │
                              │   └───────────────────────┘    │
                              └────────────────────────────────┘

Data Flow (per reading):
  Sensor Reading → Trust Verify → AI Detect → IPFS Store → Blockchain Anchor
```

---

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 18+ | Smart contracts + Frontend |
| npm | 9+ | Package management |
| Python | 3.10+ | Backend |
| pip | 23+ | Python packages |

No real IPFS node or mainnet ETH is required — the prototype uses a local
Hardhat node and simulated IPFS CIDs.

---

## Setup

### 1. Smart Contracts

```bash
cd smart_contracts
npm install
```

### 2. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

### 3. Frontend

```bash
cd frontend
npm install
```

---

## Running the System

Open **three terminals** in the project root:

**Terminal 1 — Hardhat local blockchain node**
```bash
cd smart_contracts
npx hardhat node
```

**Terminal 2 — Deploy contract + start FastAPI backend**
```bash
# Deploy the contract (once the node is running)
cd smart_contracts
npx hardhat run scripts/deploy.js --network localhost

# Start the backend
cd ../backend
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

**Terminal 3 — React frontend**
```bash
cd frontend
npm start
```

Open http://localhost:3000 in your browser.

> **No blockchain node?** The backend degrades gracefully to an in-memory
> mock store. You can run just the backend and frontend without Hardhat.

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Health check, blockchain status |
| GET | `/api/simulate` | Run simulation for all 5 sensors (S001-S005) |
| POST | `/api/sensor/submit` | Submit a single sensor reading |
| POST | `/api/sensor/batch` | Submit multiple sensor readings |
| GET | `/api/readings` | All stored blockchain readings |
| GET | `/api/dashboard` | Summary stats (totals, anomalies, alerts) |

Interactive API docs: http://localhost:8000/docs

### Example: Submit a reading

```bash
curl -X POST http://localhost:8000/api/sensor/submit \
  -H "Content-Type: application/json" \
  -d '{
    "sensor_id": "S001",
    "temperature": 28.5,
    "ph": 8.1,
    "pollution": 15.0,
    "fish_density": 120,
    "latitude": 25.0,
    "longitude": -71.0
  }'
```

---

## Smart Contract

**Contract:** `smart_contracts/contracts/BioLedger.sol`

```
storeData(sensorId, ipfsCid, dataHash, isAnomaly, isTrusted) → readingId
getReading(id) → SensorReading
detectViolation(id) → (bool violated, string reason)
getReadingCount() → uint256

Events:
  DataStored(id, sensorId, ipfsCid, isAnomaly)
  AlertTriggered(id, sensorId, reason)
```

Violations are triggered when `isAnomaly == true` or `isTrusted == false`.

---

## Key Design Decisions

- **Graceful degradation**: Backend works without a running Ethereum node by
  falling back to an in-memory mock store, making local development easy.
- **Simulated IPFS**: CIDs are `"Qm" + sha256(json)[:44]`, avoiding a real
  IPFS daemon requirement while preserving the content-addressing pattern.
- **AI at startup**: The Isolation Forest trains on 100 synthetic normal samples
  at process start, so anomaly detection is immediately available.
- **Trust via fleet stats**: Each reading is compared to the mean ± N*std of
  the concurrent sensor fleet, flagging statistical outliers.

---

## Project Structure

```
blockchain/
├── smart_contracts/
│   ├── contracts/BioLedger.sol      # Solidity contract
│   ├── scripts/deploy.js            # Deployment script
│   ├── test/BioLedger.test.js       # Hardhat tests
│   ├── hardhat.config.js
│   └── package.json
├── backend/
│   ├── main.py                      # FastAPI app + pipeline orchestration
│   ├── simulator.py                 # IoT sensor simulation
│   ├── trust_layer.py               # Statistical trust verification
│   ├── ai_module.py                 # Isolation Forest anomaly detection
│   ├── ipfs_module.py               # Simulated IPFS CID storage
│   ├── blockchain_module.py         # web3.py smart contract interface
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.js                   # Main app, tabs, auto-refresh
│   │   ├── index.js
│   │   ├── components/
│   │   │   ├── Dashboard.js         # Stats cards + recharts
│   │   │   ├── AlertsPanel.js       # Colour-coded alert list
│   │   │   ├── SensorMap.js         # react-leaflet ocean map
│   │   │   └── DataChart.js         # Reading status line chart
│   │   └── services/api.js          # Axios API client
│   ├── public/index.html
│   └── package.json
└── README.md
```
