"""
AI Anomaly Detection Module for BioLedger
Uses an Isolation Forest model trained on synthetic normal marine data
to detect anomalous sensor readings in real time.
"""

import numpy as np
from sklearn.ensemble import IsolationForest
from typing import Dict, Any


class AnomalyDetector:
    """
    Detects anomalies in marine sensor readings using an Isolation Forest.
    The model is trained at startup on synthetic normal data so it can
    immediately score incoming readings.

    Features used:
        [temperature, ph, pollution, fish_density]
    """

    FEATURE_ORDER = ["temperature", "ph", "pollution", "fish_density"]

    # Normal distribution parameters — must match simulator's normal output ranges
    # Normal:  temp 22–30, ph 7.6–8.4, pollution 0–35, fish_density 80–180
    # Anomaly: temp 36–42, ph 5.5–6.8, pollution 80–150, fish_density 0–50
    NORMAL_PARAMS = {
        "temperature": (26.0, 2.0),   # centre of 22–30 range
        "ph":          (8.0, 0.2),    # centre of 7.6–8.4 range
        "pollution":   (17.5, 7.0),   # centre of 0–35 range
        "fish_density":(130.0, 25.0), # centre of 80–180 range
    }

    def __init__(self):
        self._model = IsolationForest(contamination=0.1, random_state=42)
        training_data = self._generate_training_data()
        self._model.fit(training_data)

    def _generate_training_data(self) -> np.ndarray:
        """
        Generate 100 synthetic normal samples for initial model training.

        Returns:
            numpy array of shape (100, 4) with columns
            [temperature, ph, pollution, fish_density]
        """
        rng = np.random.default_rng(seed=42)
        samples = []
        for feature in self.FEATURE_ORDER:
            mean, std = self.NORMAL_PARAMS[feature]
            col = rng.normal(loc=mean, scale=std, size=500)
            samples.append(col)
        return np.column_stack(samples)  # shape (500, 4)

    def detect(self, reading: Dict[str, Any]) -> Dict[str, Any]:
        """
        Score a single sensor reading for anomaly likelihood.

        Args:
            reading: dict containing at least temperature, ph, pollution, fish_density

        Returns:
            dict with:
                is_anomaly (bool): True if the model classifies this as an outlier.
                anomaly_score (float): Normalised score in [0, 1]; higher = more anomalous.
                reason (str): Human-readable explanation.
        """
        features = np.array(
            [[reading.get(f, 0.0) for f in self.FEATURE_ORDER]], dtype=float
        )

        # predict returns +1 (normal) or -1 (anomaly)
        prediction = self._model.predict(features)[0]

        # decision_function returns negative values for anomalies; more negative = worse
        raw_score = self._model.decision_function(features)[0]

        # Normalise to [0, 1] where 1 = highly anomalous
        # Typical range of decision_function is roughly [-0.5, 0.5]
        anomaly_score = float(max(0.0, min(1.0, 0.5 - float(raw_score))))

        is_anomaly = bool(prediction == -1)

        # Build a human-readable reason
        if is_anomaly:
            # Identify which features are most out of range
            reasons = []
            temp = reading.get("temperature", 0)
            ph = reading.get("ph", 0)
            poll = reading.get("pollution", 0)
            density = reading.get("fish_density", 0)

            t_mean, t_std = self.NORMAL_PARAMS["temperature"]
            p_mean, p_std = self.NORMAL_PARAMS["ph"]
            pl_mean, pl_std = self.NORMAL_PARAMS["pollution"]
            d_mean, d_std = self.NORMAL_PARAMS["fish_density"]

            if abs(temp - t_mean) > 2 * t_std:
                reasons.append(f"temperature ({temp:.1f}°C)")
            if abs(ph - p_mean) > 2 * p_std:
                reasons.append(f"pH ({ph:.2f})")
            if abs(poll - pl_mean) > 2 * pl_std:
                reasons.append(f"pollution ({poll:.1f} ppm)")
            if abs(density - d_mean) > 2 * d_std:
                reasons.append(f"fish density ({density})")

            if reasons:
                reason = f"Anomalous values detected: {', '.join(reasons)}"
            else:
                reason = f"Multivariate anomaly detected (score={anomaly_score:.3f})"
        else:
            reason = "Reading within normal parameters"

        return {
            "is_anomaly": is_anomaly,
            "anomaly_score": round(anomaly_score, 4),
            "reason": reason,
        }
