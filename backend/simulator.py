"""
IoT Data Simulator for BioLedger
Generates realistic marine sensor readings for testing and demonstration.
"""

import random
import time
from datetime import datetime, timezone
from typing import List, Dict, Any


class SensorSimulator:
    """Simulates IoT sensor readings from marine monitoring buoys."""

    # Approximate ocean region coordinates for realistic GPS data
    OCEAN_REGIONS = [
        {"name": "Atlantic", "lat_range": (10.0, 55.0), "lon_range": (-70.0, -10.0)},
        {"name": "Pacific", "lat_range": (-20.0, 40.0), "lon_range": (-170.0, -100.0)},
        {"name": "Indian", "lat_range": (-30.0, 25.0), "lon_range": (50.0, 100.0)},
        {"name": "Arctic", "lat_range": (65.0, 85.0), "lon_range": (-180.0, 180.0)},
        {"name": "Southern", "lat_range": (-70.0, -45.0), "lon_range": (-180.0, 180.0)},
    ]

    def __init__(self):
        self._sensor_positions: Dict[str, Dict[str, float]] = {}

    def _get_or_assign_position(self, sensor_id: str) -> Dict[str, float]:
        """Assign a fixed approximate GPS position to a sensor if not already set."""
        if sensor_id not in self._sensor_positions:
            region = random.choice(self.OCEAN_REGIONS)
            lat = random.uniform(*region["lat_range"])
            lon_min, lon_max = region["lon_range"]
            lon = random.uniform(lon_min, lon_max)
            self._sensor_positions[sensor_id] = {"latitude": lat, "longitude": lon}
        return self._sensor_positions[sensor_id]

    def generate_reading(self, sensor_id: str) -> Dict[str, Any]:
        """
        Generate a simulated sensor reading for the given sensor ID.

        Args:
            sensor_id: Unique sensor identifier (e.g. 'S001')

        Returns:
            dict with sensor_id, timestamp, temperature, ph, pollution,
            fish_density, latitude, longitude, gps_location
        """
        pos = self._get_or_assign_position(sensor_id)

        # Inject occasional anomalies (roughly 10% of readings)
        inject_anomaly = random.random() < 0.10

        if inject_anomaly:
            anomaly_type = random.choice(["pollution_spike", "temp_spike", "ph_drift"])
            if anomaly_type == "pollution_spike":
                temperature = round(random.uniform(20.0, 32.0), 2)
                ph = round(random.uniform(7.5, 8.5), 2)
                pollution = round(random.uniform(80.0, 150.0), 2)  # High pollution
                fish_density = int(random.uniform(0, 50))  # Low due to pollution
            elif anomaly_type == "temp_spike":
                temperature = round(random.uniform(36.0, 42.0), 2)  # Extreme heat
                ph = round(random.uniform(7.5, 8.5), 2)
                pollution = round(random.uniform(0.0, 100.0), 2)
                fish_density = int(random.uniform(0, 200))
            else:  # ph_drift
                temperature = round(random.uniform(20.0, 32.0), 2)
                ph = round(random.uniform(5.5, 6.8), 2)  # Acidic drift
                pollution = round(random.uniform(0.0, 100.0), 2)
                fish_density = int(random.uniform(0, 80))
        else:
            # Normal reading ranges — kept tight so anomalies are clearly separable
            temperature = round(random.uniform(22.0, 30.0), 2)
            ph = round(random.uniform(7.6, 8.4), 2)
            pollution = round(random.uniform(0.0, 35.0), 2)
            fish_density = int(random.uniform(80, 180))

        # Add small GPS drift to simulate buoy movement
        latitude = round(pos["latitude"] + random.uniform(-0.01, 0.01), 6)
        longitude = round(pos["longitude"] + random.uniform(-0.01, 0.01), 6)

        return {
            "sensor_id": sensor_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "temperature": temperature,
            "ph": ph,
            "pollution": pollution,
            "fish_density": fish_density,
            "latitude": latitude,
            "longitude": longitude,
            "gps_location": f"{latitude},{longitude}",
        }

    def generate_fleet(self, n: int = 5) -> List[Dict[str, Any]]:
        """
        Generate readings from a fleet of n sensors.

        Args:
            n: Number of sensors to simulate (default 5, uses S001-S005)

        Returns:
            List of sensor reading dicts
        """
        readings = []
        for i in range(1, n + 1):
            sensor_id = f"S{i:03d}"
            reading = self.generate_reading(sensor_id)
            readings.append(reading)
        return readings
