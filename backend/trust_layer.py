"""
Trust Layer for BioLedger
Verifies sensor readings against fleet statistics to detect outliers
and potentially malfunctioning or spoofed sensors.
"""

import statistics
from typing import List, Dict, Any, Tuple


class TrustVerifier:
    """
    Verifies individual sensor readings against the broader sensor fleet.
    Uses statistical analysis to detect sensors that deviate significantly
    from the fleet norm, flagging them as potentially untrustworthy.
    """

    # Thresholds
    POLLUTION_STD_MULTIPLIER = 2.0
    TEMP_STD_MULTIPLIER = 2.0
    PH_STD_MULTIPLIER = 2.5
    PH_ABSOLUTE_MIN = 7.0
    PH_ABSOLUTE_MAX = 9.0
    FLAG_PENALTY = 0.25

    def _safe_std(self, values: List[float]) -> float:
        """Return std dev; fall back to 0 if fewer than 2 values."""
        if len(values) < 2:
            return 0.0
        return statistics.stdev(values)

    def _safe_mean(self, values: List[float]) -> float:
        """Return mean; fall back to 0 if empty list."""
        if not values:
            return 0.0
        return statistics.mean(values)

    def verify_sensor(
        self,
        reading: Dict[str, Any],
        fleet_readings: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        """
        Verify a single sensor reading against the fleet.

        Args:
            reading: The sensor reading to verify.
            fleet_readings: List of all sensor readings in this cycle (including
                            the reading under review).

        Returns:
            dict with keys:
                is_trusted (bool): Whether the reading is considered trustworthy.
                trust_score (float): 0.0 - 1.0 confidence score.
                flags (list[str]): Human-readable list of issues found.
        """
        flags: List[str] = []

        # Extract fleet values (all sensors including current)
        poll_values = [r["pollution"] for r in fleet_readings if "pollution" in r]
        temp_values = [r["temperature"] for r in fleet_readings if "temperature" in r]
        ph_values = [r["ph"] for r in fleet_readings if "ph" in r]

        fleet_poll_mean = self._safe_mean(poll_values)
        fleet_poll_std = self._safe_std(poll_values)

        fleet_temp_mean = self._safe_mean(temp_values)
        fleet_temp_std = self._safe_std(temp_values)

        fleet_ph_mean = self._safe_mean(ph_values)
        fleet_ph_std = self._safe_std(ph_values)

        # --- Pollution check ---
        threshold_poll = fleet_poll_mean + self.POLLUTION_STD_MULTIPLIER * fleet_poll_std
        if reading.get("pollution", 0) > threshold_poll:
            flags.append(
                f"Pollution {reading['pollution']:.1f} ppm exceeds fleet threshold "
                f"({threshold_poll:.1f} ppm)"
            )

        # --- Temperature check ---
        threshold_temp = fleet_temp_mean + self.TEMP_STD_MULTIPLIER * fleet_temp_std
        if reading.get("temperature", 0) > threshold_temp:
            flags.append(
                f"Temperature {reading['temperature']:.1f}°C exceeds fleet threshold "
                f"({threshold_temp:.1f}°C)"
            )

        # --- pH checks ---
        ph = reading.get("ph", 8.0)

        # Absolute bounds
        if ph < self.PH_ABSOLUTE_MIN or ph > self.PH_ABSOLUTE_MAX:
            flags.append(
                f"pH {ph:.2f} outside absolute safe range "
                f"[{self.PH_ABSOLUTE_MIN}, {self.PH_ABSOLUTE_MAX}]"
            )

        # Statistical deviation
        threshold_ph_high = fleet_ph_mean + self.PH_STD_MULTIPLIER * fleet_ph_std
        threshold_ph_low = fleet_ph_mean - self.PH_STD_MULTIPLIER * fleet_ph_std
        if ph > threshold_ph_high or ph < threshold_ph_low:
            flags.append(
                f"pH {ph:.2f} deviates significantly from fleet mean "
                f"({fleet_ph_mean:.2f} ± {self.PH_STD_MULTIPLIER}σ)"
            )

        # Calculate trust score (penalise per flag, floor at 0)
        trust_score = max(0.0, 1.0 - len(flags) * self.FLAG_PENALTY)
        is_trusted = len(flags) == 0

        return {
            "is_trusted": is_trusted,
            "trust_score": round(trust_score, 4),
            "flags": flags,
        }
