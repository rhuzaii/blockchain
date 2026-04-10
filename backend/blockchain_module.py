"""
Blockchain Interface Module for BioLedger
Handles all interactions with the deployed BioLedger smart contract
via web3.py. Falls back to mock data when the node is not reachable.
"""

import json
import os
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

BASE_DIR = Path(__file__).resolve().parent

CONTRACT_ADDRESS_FILE = BASE_DIR / "contract_address.json"
CONTRACT_ABI_FILE = (
    BASE_DIR.parent
    / "smart_contracts"
    / "artifacts"
    / "contracts"
    / "BioLedger.sol"
    / "BioLedger.json"
)

# Mock store used when blockchain is unavailable
_MOCK_STORE: List[Dict[str, Any]] = []


def _make_mock_reading(
    reading_id: int,
    sensor_id: str,
    ipfs_cid: str,
    data_hash: bytes,
    is_anomaly: bool,
    is_trusted: bool,
) -> Dict[str, Any]:
    return {
        "id": reading_id,
        "sensorId": sensor_id,
        "ipfsCid": ipfs_cid,
        "dataHash": "0x" + data_hash.hex() if isinstance(data_hash, bytes) else str(data_hash),
        "timestamp": int(time.time()),
        "isAnomaly": is_anomaly,
        "isTrusted": is_trusted,
    }


class BlockchainModule:
    """
    Wraps the BioLedger smart contract for reading and writing sensor data.
    Degrades gracefully to an in-memory mock store when the Hardhat node
    is not running or the contract has not been deployed yet.
    """

    def __init__(self):
        self._web3 = None
        self._contract = None
        self._account = None
        self._available = False

        try:
            from web3 import Web3

            provider_url = os.getenv("WEB3_PROVIDER_URL", "http://127.0.0.1:8545")
            w3 = Web3(Web3.HTTPProvider(provider_url, request_kwargs={"timeout": 5}))

            if not w3.is_connected():
                raise ConnectionError(f"Cannot connect to Ethereum node at {provider_url}")

            self._web3 = w3
            self._account = w3.eth.accounts[0]

            # Load contract address
            if not CONTRACT_ADDRESS_FILE.exists():
                raise FileNotFoundError(
                    f"contract_address.json not found at {CONTRACT_ADDRESS_FILE}. "
                    "Run: cd smart_contracts && npx hardhat run scripts/deploy.js --network localhost"
                )

            with open(CONTRACT_ADDRESS_FILE) as f:
                addr_data = json.load(f)
            contract_address = addr_data["address"]

            # Load contract ABI
            if not CONTRACT_ABI_FILE.exists():
                raise FileNotFoundError(
                    f"Contract ABI not found at {CONTRACT_ABI_FILE}. "
                    "Run: cd smart_contracts && npx hardhat compile"
                )

            with open(CONTRACT_ABI_FILE) as f:
                artifact = json.load(f)
            abi = artifact["abi"]

            self._contract = w3.eth.contract(
                address=Web3.to_checksum_address(contract_address), abi=abi
            )
            self._available = True
            print(f"[blockchain] Connected to node, contract at {contract_address}")

        except Exception as exc:
            print(f"[blockchain] WARNING: Blockchain not available ({exc}). Using mock store.")

    @property
    def is_available(self) -> bool:
        return self._available

    def store_reading(
        self,
        sensor_id: str,
        ipfs_cid: str,
        data_hash: bytes,
        is_anomaly: bool,
        is_trusted: bool,
    ) -> str:
        """
        Store a sensor reading on-chain (or in mock store).

        Returns:
            Transaction hash string (or mock ID string).
        """
        if self._available:
            try:
                tx_hash = self._contract.functions.storeData(
                    sensor_id,
                    ipfs_cid,
                    data_hash,
                    is_anomaly,
                    is_trusted,
                ).transact({"from": self._account, "gas": 300000})
                receipt = self._web3.eth.wait_for_transaction_receipt(tx_hash, timeout=30)
                return receipt.transactionHash.hex()
            except Exception as exc:
                print(f"[blockchain] tx error: {exc}, falling back to mock store")

        # Mock fallback
        reading_id = len(_MOCK_STORE)
        record = _make_mock_reading(
            reading_id, sensor_id, ipfs_cid, data_hash, is_anomaly, is_trusted
        )
        _MOCK_STORE.append(record)
        return f"mock_tx_{reading_id:04d}"

    def get_reading(self, reading_id: int) -> Optional[Dict[str, Any]]:
        """
        Retrieve a stored reading by its on-chain ID.

        Returns:
            dict or None if not found.
        """
        if self._available:
            try:
                r = self._contract.functions.getReading(reading_id).call()
                return {
                    "id": reading_id,
                    "sensorId": r[0],
                    "ipfsCid": r[1],
                    "dataHash": r[2].hex() if isinstance(r[2], bytes) else str(r[2]),
                    "timestamp": r[3],
                    "isAnomaly": r[4],
                    "isTrusted": r[5],
                }
            except Exception as exc:
                print(f"[blockchain] getReading error: {exc}")
                return None

        # Mock fallback
        if reading_id < len(_MOCK_STORE):
            return _MOCK_STORE[reading_id]
        return None

    def get_all_readings(self) -> List[Dict[str, Any]]:
        """
        Retrieve every stored reading.

        Returns:
            List of reading dicts.
        """
        if self._available:
            try:
                count = self._contract.functions.getReadingCount().call()
                results = []
                for i in range(count):
                    r = self.get_reading(i)
                    if r:
                        results.append(r)
                return results
            except Exception as exc:
                print(f"[blockchain] getAllReadings error: {exc}")
                return list(_MOCK_STORE)

        return list(_MOCK_STORE)

    def get_reading_count(self) -> int:
        """Return the total number of stored readings."""
        if self._available:
            try:
                return self._contract.functions.getReadingCount().call()
            except Exception:
                pass
        return len(_MOCK_STORE)
