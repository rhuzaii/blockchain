// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/// @title BioLedger - Tamper-proof Marine Biodiversity Tracking
/// @notice Stores sensor readings from marine IoT devices on-chain
contract BioLedger {
    struct SensorReading {
        string sensorId;
        string ipfsCid;
        bytes32 dataHash;
        uint256 timestamp;
        bool isAnomaly;
        bool isTrusted;
    }

    mapping(uint256 => SensorReading) public readings;
    uint256 public readingCount;

    event DataStored(
        uint256 indexed id,
        string sensorId,
        string ipfsCid,
        bool isAnomaly
    );

    event AlertTriggered(
        uint256 indexed id,
        string sensorId,
        string reason
    );

    /// @notice Store a new sensor reading on-chain
    /// @param sensorId The unique identifier of the sensor
    /// @param ipfsCid The IPFS content identifier for the full data
    /// @param dataHash SHA256 hash of the raw data for integrity verification
    /// @param isAnomaly Whether the AI module flagged this reading as anomalous
    /// @param isTrusted Whether the trust layer verified this sensor reading
    /// @return id The unique reading ID assigned to this entry
    function storeData(
        string memory sensorId,
        string memory ipfsCid,
        bytes32 dataHash,
        bool isAnomaly,
        bool isTrusted
    ) public returns (uint256) {
        uint256 id = readingCount;
        readings[id] = SensorReading({
            sensorId: sensorId,
            ipfsCid: ipfsCid,
            dataHash: dataHash,
            timestamp: block.timestamp,
            isAnomaly: isAnomaly,
            isTrusted: isTrusted
        });
        readingCount++;

        emit DataStored(id, sensorId, ipfsCid, isAnomaly);

        // Trigger alert if violation detected
        (bool violated, string memory reason) = _checkViolation(id);
        if (violated) {
            emit AlertTriggered(id, sensorId, reason);
        }

        return id;
    }

    /// @notice Internal violation check logic
    function _checkViolation(uint256 readingId)
        internal
        view
        returns (bool, string memory)
    {
        SensorReading storage r = readings[readingId];
        if (r.isAnomaly && !r.isTrusted) {
            return (true, "Anomaly detected and sensor untrusted");
        }
        if (r.isAnomaly) {
            return (true, "Anomaly detected in sensor reading");
        }
        if (!r.isTrusted) {
            return (true, "Sensor reading failed trust verification");
        }
        return (false, "");
    }

    /// @notice Public view to check for violations on a stored reading
    /// @param readingId The ID of the reading to check
    /// @return violated Whether a violation was detected
    /// @return reason Human-readable reason for the violation
    function detectViolation(uint256 readingId)
        public
        view
        returns (bool violated, string memory reason)
    {
        require(readingId < readingCount, "Reading does not exist");
        return _checkViolation(readingId);
    }

    /// @notice Retrieve a stored reading by ID
    /// @param id The reading ID
    /// @return The full SensorReading struct
    function getReading(uint256 id)
        public
        view
        returns (SensorReading memory)
    {
        require(id < readingCount, "Reading does not exist");
        return readings[id];
    }

    /// @notice Get the total number of readings stored
    /// @return The current reading count
    function getReadingCount() public view returns (uint256) {
        return readingCount;
    }
}
