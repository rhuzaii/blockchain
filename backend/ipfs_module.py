"""
IPFS Storage Module for BioLedger
Simulates IPFS content-addressed storage using SHA-256 hashing.
In production this would connect to a real IPFS node via the HTTP API.
"""

import hashlib
import json
from typing import Dict, Any, Optional


class IPFSModule:
    """
    Simulates IPFS-style content-addressed storage.

    CIDs are generated as "Qm" + first 44 hex characters of the SHA-256
    of the JSON-serialised data, matching the expected CID format for
    a prototype environment where no real IPFS node is available.
    """

    def __init__(self):
        # In-memory store mapping CID -> data dict
        self.storage: Dict[str, Dict[str, Any]] = {}

    def _compute_cid(self, data_str: str) -> str:
        """Compute a deterministic simulated IPFS CID from a JSON string."""
        sha256_hex = hashlib.sha256(data_str.encode("utf-8")).hexdigest()
        # IPFS CIDv0 starts with "Qm"; we take 44 hex chars after to fill 46 chars total
        return "Qm" + sha256_hex[:44]

    def store_data(self, data_dict: Dict[str, Any]) -> str:
        """
        Store a data dictionary in the simulated IPFS layer.

        Args:
            data_dict: Arbitrary JSON-serialisable dictionary.

        Returns:
            Simulated IPFS CID string (e.g. "Qmabc123...")
        """
        # Sort keys for deterministic serialisation
        json_str = json.dumps(data_dict, sort_keys=True, default=str)
        cid = self._compute_cid(json_str)
        self.storage[cid] = data_dict
        return cid

    def retrieve_data(self, cid: str) -> Optional[Dict[str, Any]]:
        """
        Retrieve data previously stored under the given CID.

        Args:
            cid: The IPFS CID returned by store_data.

        Returns:
            The stored data dict, or None if not found.
        """
        return self.storage.get(cid)

    def get_data_hash(self, data_dict: Dict[str, Any]) -> bytes:
        """
        Compute the SHA-256 hash of a data dict suitable for on-chain storage.

        Args:
            data_dict: The data to hash.

        Returns:
            32-byte SHA-256 digest.
        """
        json_str = json.dumps(data_dict, sort_keys=True, default=str)
        return hashlib.sha256(json_str.encode("utf-8")).digest()
