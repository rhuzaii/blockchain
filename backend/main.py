"""
BioLedger FastAPI Backend
Orchestrates the full data pipeline: simulation → trust verification →
AI anomaly detection → IPFS storage → blockchain anchoring.
"""

from __future__ import annotations

import time
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ai_module import AnomalyDetector
from blockchain_module import BlockchainModule
from ipfs_module import IPFSModule
from simulator import SensorSimulator
from trust_layer import TrustVerifier

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

app = FastAPI(
    title="BioLedger API",
    description="Blockchain-based tamper-proof marine biodiversity tracking system",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Module singletons (initialised at startup)
# ---------------------------------------------------------------------------

simulator = SensorSimulator()
trust_verifier = TrustVerifier()
anomaly_detector = AnomalyDetector()
ipfs_module = IPFSModule()
blockchain_module = BlockchainModule()

# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------


class SensorData(BaseModel):
    sensor_id: str = Field(..., description="Unique sensor identifier, e.g. S001")
    temperature: float = Field(..., ge=-10.0, le=60.0, description="Sea temperature in °C")
    ph: float = Field(..., ge=0.0, le=14.0, description="pH level")
    pollution: float = Field(..., ge=0.0, le=1000.0, description="Pollution level in ppm")
    fish_density: int = Field(..., ge=0, le=10000, description="Fish density per km²")
    latitude: float = Field(..., ge=-90.0, le=90.0, description="GPS latitude")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="GPS longitude")


class ProcessingResult(BaseModel):
    sensor_id: str
    ipfs_cid: str
    tx_hash: str
    is_anomaly: bool
    is_trusted: bool
    trust_score: float
    anomaly_score: float
    reason: str
    flags: List[str]
    timestamp: str


# ---------------------------------------------------------------------------
# Pipeline helper
# ---------------------------------------------------------------------------


def _run_pipeline(
    reading: Dict[str, Any],
    fleet_readings: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Execute the full BioLedger data pipeline for a single reading.

    Steps:
        1. Trust verification (statistical fleet comparison)
        2. AI anomaly detection (Isolation Forest)
        3. IPFS storage (simulated CID)
        4. Blockchain anchoring

    Returns a dict with all pipeline outputs.
    """
    # 1. Trust verification
    trust_result = trust_verifier.verify_sensor(reading, fleet_readings)

    # 2. AI anomaly detection
    ai_result = anomaly_detector.detect(reading)

    # 3. Merge pipeline metadata into the stored payload
    full_payload = {
        **reading,
        "is_anomaly": ai_result["is_anomaly"],
        "is_trusted": trust_result["is_trusted"],
        "trust_score": trust_result["trust_score"],
        "anomaly_score": ai_result["anomaly_score"],
        "anomaly_reason": ai_result["reason"],
        "trust_flags": trust_result["flags"],
    }

    # 4. Store in IPFS
    ipfs_cid = ipfs_module.store_data(full_payload)
    data_hash_bytes = ipfs_module.get_data_hash(full_payload)

    # 5. Anchor on blockchain
    tx_hash = blockchain_module.store_reading(
        sensor_id=reading["sensor_id"],
        ipfs_cid=ipfs_cid,
        data_hash=data_hash_bytes,
        is_anomaly=ai_result["is_anomaly"],
        is_trusted=trust_result["is_trusted"],
    )

    return {
        "sensor_id": reading["sensor_id"],
        "ipfs_cid": ipfs_cid,
        "tx_hash": tx_hash,
        "is_anomaly": ai_result["is_anomaly"],
        "is_trusted": trust_result["is_trusted"],
        "trust_score": trust_result["trust_score"],
        "anomaly_score": ai_result["anomaly_score"],
        "reason": ai_result["reason"],
        "flags": trust_result["flags"],
        "timestamp": reading.get("timestamp", ""),
    }


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@app.get("/", tags=["Health"])
async def root():
    """Health check endpoint."""
    return {
        "status": "ok",
        "service": "BioLedger API",
        "blockchain_available": blockchain_module.is_available,
    }


@app.post("/api/sensor/submit", response_model=ProcessingResult, tags=["Sensor"])
async def submit_sensor(data: SensorData):
    """
    Submit a single sensor reading through the full pipeline.
    Generates a simulated fleet for trust verification context.
    """
    reading = data.model_dump()
    reading["timestamp"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    reading["gps_location"] = f"{data.latitude},{data.longitude}"

    # Generate a fleet to provide statistical context for trust verification
    fleet = simulator.generate_fleet(n=5)
    # Replace the fleet entry for this sensor_id with the actual reading
    fleet = [r for r in fleet if r["sensor_id"] != reading["sensor_id"]]
    fleet.append(reading)

    result = _run_pipeline(reading, fleet)
    return ProcessingResult(**result)


@app.post("/api/sensor/batch", tags=["Sensor"])
async def submit_batch(readings: List[SensorData]):
    """Submit multiple sensor readings in one call."""
    if not readings:
        raise HTTPException(status_code=400, detail="No readings provided")

    fleet_raw = [r.model_dump() for r in readings]
    results = []
    for raw in fleet_raw:
        raw["timestamp"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        raw["gps_location"] = f"{raw['latitude']},{raw['longitude']}"
        result = _run_pipeline(raw, fleet_raw)
        results.append(result)

    return {"processed": len(results), "results": results}


@app.get("/api/simulate", tags=["Simulation"])
async def simulate():
    """
    Trigger one simulation cycle for all 5 sensors (S001–S005).
    Returns the processed results for each sensor.
    """
    fleet = simulator.generate_fleet(n=5)
    results = []
    for reading in fleet:
        result = _run_pipeline(reading, fleet)
        results.append(result)

    return {
        "simulated": len(results),
        "results": results,
    }


@app.get("/api/readings", tags=["Data"])
async def get_readings():
    """Return all readings stored on the blockchain (or mock store)."""
    readings = blockchain_module.get_all_readings()
    return {"count": len(readings), "readings": readings}


@app.get("/api/dashboard", tags=["Data"])
async def get_dashboard():
    """
    Return summary statistics for the dashboard.
    Includes total readings, anomaly count, untrusted count, and recent alerts.
    """
    readings = blockchain_module.get_all_readings()

    total = len(readings)
    anomaly_count = sum(1 for r in readings if r.get("isAnomaly", False))
    untrusted_count = sum(1 for r in readings if not r.get("isTrusted", True))

    # Recent alerts: readings that are anomalous OR untrusted (last 20)
    alerts = [
        r for r in readings if r.get("isAnomaly", False) or not r.get("isTrusted", True)
    ]
    recent_alerts = alerts[-20:]

    # Active sensors: unique sensor IDs seen in all readings
    active_sensors = len({r.get("sensorId", "") for r in readings if r.get("sensorId")})

    return {
        "total_readings": total,
        "anomaly_count": anomaly_count,
        "untrusted_count": untrusted_count,
        "active_sensors": active_sensors,
        "recent_alerts": recent_alerts,
        "blockchain_available": blockchain_module.is_available,
    }
