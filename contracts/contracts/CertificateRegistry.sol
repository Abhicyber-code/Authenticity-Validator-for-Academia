// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

/**
 * @title CertificateRegistry
 * @dev Smart contract for managing academic certificate authenticity
 * @author Bramha Team
 */
contract CertificateRegistry is AccessControl, Pausable, ReentrancyGuard {
    using Counters for Counters.Counter;

    // Role definitions
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    // Certificate structure
    struct Certificate {
        bytes32 documentHash;           // SHA256 hash of the document
        string ipfsHash;               // IPFS hash for document storage
        address issuer;                // Address of the issuing authority
        address recipient;             // Address of the certificate recipient
        uint256 issuedAt;             // Timestamp when issued
        uint256 expiresAt;            // Expiration timestamp (0 if never expires)
        bool isRevoked;               // Revocation status
        uint256 revokedAt;            // Timestamp when revoked
        string metadata;              // Additional metadata (JSON string)
        uint8 version;                // Certificate format version
    }

    // Institution structure
    struct Institution {
        string name;                  // Institution name
        string domain;               // Email domain for verification
        bool isActive;               // Active status
        uint256 registeredAt;        // Registration timestamp
        string publicKey;            // Institution's public key for verification
        string metadata;             // Additional institution metadata
    }

    // Events
    event CertificateIssued(
        uint256 indexed certificateId,
        bytes32 indexed documentHash,
        address indexed issuer,
        address recipient,
        string ipfsHash
    );

    event CertificateRevoked(
        uint256 indexed certificateId,
        bytes32 indexed documentHash,
        address indexed issuer,
        uint256 revokedAt,
        string reason
    );

    event CertificateVerified(
        uint256 indexed certificateId,
        bytes32 indexed documentHash,
        address indexed verifier,
        uint256 verifiedAt
    );

    event InstitutionRegistered(
        address indexed institutionAddress,
        string name,
        string domain
    );

    event InstitutionStatusChanged(
        address indexed institutionAddress,
        bool isActive
    );

    // State variables
    Counters.Counter private _certificateIds;
    
    mapping(uint256 => Certificate) public certificates;
    mapping(bytes32 => uint256) public documentHashToCertificateId;
    mapping(address => Institution) public institutions;
    mapping(address => uint256[]) public issuerCertificates;
    mapping(address => uint256[]) public recipientCertificates;
    
    // Statistics
    uint256 public totalIssuedCertificates;
    uint256 public totalRevokedCertificates;
    uint256 public totalVerifications;

    // Modifiers
    modifier onlyValidInstitution() {
        require(institutions[msg.sender].isActive, "Institution not active");
        _;
    }

    modifier certificateExists(uint256 certificateId) {
        require(certificateId <= _certificateIds.current() && certificateId > 0, "Certificate does not exist");
        _;
    }

    modifier notRevoked(uint256 certificateId) {
        require(!certificates[certificateId].isRevoked, "Certificate is revoked");
        _;
    }

    modifier notExpired(uint256 certificateId) {
        Certificate memory cert = certificates[certificateId];
        require(cert.expiresAt == 0 || cert.expiresAt > block.timestamp, "Certificate has expired");
        _;
    }

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(ISSUER_ROLE, msg.sender);
        _grantRole(VERIFIER_ROLE, msg.sender);
    }

    /**
     * @dev Register a new institution
     * @param institutionAddress Address of the institution
     * @param name Name of the institution
     * @param domain Email domain of the institution
     * @param publicKey Public key for verification
     * @param metadata Additional metadata (JSON string)
     */
    function registerInstitution(
        address institutionAddress,
        string memory name,
        string memory domain,
        string memory publicKey,
        string memory metadata
    ) external onlyRole(ADMIN_ROLE) {
        require(institutionAddress != address(0), "Invalid institution address");
        require(bytes(name).length > 0, "Institution name required");
        require(bytes(domain).length > 0, "Institution domain required");
        require(!institutions[institutionAddress].isActive, "Institution already registered");

        institutions[institutionAddress] = Institution({
            name: name,
            domain: domain,
            isActive: true,
            registeredAt: block.timestamp,
            publicKey: publicKey,
            metadata: metadata
        });

        _grantRole(ISSUER_ROLE, institutionAddress);
        
        emit InstitutionRegistered(institutionAddress, name, domain);
    }

    /**
     * @dev Update institution status
     * @param institutionAddress Address of the institution
     * @param isActive New active status
     */
    function updateInstitutionStatus(
        address institutionAddress,
        bool isActive
    ) external onlyRole(ADMIN_ROLE) {
        require(institutions[institutionAddress].registeredAt > 0, "Institution not registered");
        
        institutions[institutionAddress].isActive = isActive;
        
        if (isActive) {
            _grantRole(ISSUER_ROLE, institutionAddress);
        } else {
            _revokeRole(ISSUER_ROLE, institutionAddress);
        }
        
        emit InstitutionStatusChanged(institutionAddress, isActive);
    }

    /**
     * @dev Issue a new certificate
     * @param documentHash SHA256 hash of the document
     * @param ipfsHash IPFS hash for document storage
     * @param recipient Address of the certificate recipient
     * @param expiresAt Expiration timestamp (0 if never expires)
     * @param metadata Additional metadata (JSON string)
     */
    function issueCertificate(
        bytes32 documentHash,
        string memory ipfsHash,
        address recipient,
        uint256 expiresAt,
        string memory metadata
    ) external 
        onlyRole(ISSUER_ROLE) 
        onlyValidInstitution 
        whenNotPaused 
        nonReentrant 
        returns (uint256) 
    {
        require(documentHash != bytes32(0), "Invalid document hash");
        require(bytes(ipfsHash).length > 0, "IPFS hash required");
        require(recipient != address(0), "Invalid recipient address");
        require(documentHashToCertificateId[documentHash] == 0, "Certificate already exists");
        require(expiresAt == 0 || expiresAt > block.timestamp, "Invalid expiration time");

        _certificateIds.increment();
        uint256 certificateId = _certificateIds.current();

        certificates[certificateId] = Certificate({
            documentHash: documentHash,
            ipfsHash: ipfsHash,
            issuer: msg.sender,
            recipient: recipient,
            issuedAt: block.timestamp,
            expiresAt: expiresAt,
            isRevoked: false,
            revokedAt: 0,
            metadata: metadata,
            version: 1
        });

        documentHashToCertificateId[documentHash] = certificateId;
        issuerCertificates[msg.sender].push(certificateId);
        recipientCertificates[recipient].push(certificateId);
        
        totalIssuedCertificates++;

        emit CertificateIssued(certificateId, documentHash, msg.sender, recipient, ipfsHash);
        
        return certificateId;
    }

    /**
     * @dev Revoke a certificate
     * @param certificateId ID of the certificate to revoke
     * @param reason Reason for revocation
     */
    function revokeCertificate(
        uint256 certificateId,
        string memory reason
    ) external 
        certificateExists(certificateId) 
        whenNotPaused 
        nonReentrant 
    {
        Certificate storage cert = certificates[certificateId];
        require(cert.issuer == msg.sender || hasRole(ADMIN_ROLE, msg.sender), "Not authorized to revoke");
        require(!cert.isRevoked, "Certificate already revoked");

        cert.isRevoked = true;
        cert.revokedAt = block.timestamp;
        
        totalRevokedCertificates++;

        emit CertificateRevoked(certificateId, cert.documentHash, cert.issuer, block.timestamp, reason);
    }

    /**
     * @dev Verify a certificate by document hash
     * @param documentHash SHA256 hash of the document
     * @return certificateId ID of the certificate
     * @return isValid Whether the certificate is valid
     * @return certificate Certificate data
     */
    function verifyCertificate(bytes32 documentHash) 
        external 
        view 
        returns (
            uint256 certificateId,
            bool isValid,
            Certificate memory certificate
        ) 
    {
        certificateId = documentHashToCertificateId[documentHash];
        
        if (certificateId == 0) {
            return (0, false, Certificate({
                documentHash: bytes32(0),
                ipfsHash: "",
                issuer: address(0),
                recipient: address(0),
                issuedAt: 0,
                expiresAt: 0,
                isRevoked: false,
                revokedAt: 0,
                metadata: "",
                version: 0
            }));
        }

        certificate = certificates[certificateId];
        
        // Check if certificate is valid
        isValid = !certificate.isRevoked && 
                 institutions[certificate.issuer].isActive &&
                 (certificate.expiresAt == 0 || certificate.expiresAt > block.timestamp);
    }

    /**
     * @dev Record a verification event
     * @param documentHash SHA256 hash of the document being verified
     */
    function recordVerification(bytes32 documentHash) external whenNotPaused {
        uint256 certificateId = documentHashToCertificateId[documentHash];
        require(certificateId > 0, "Certificate does not exist");
        
        totalVerifications++;
        
        emit CertificateVerified(certificateId, documentHash, msg.sender, block.timestamp);
    }

    /**
     * @dev Get certificates issued by an institution
     * @param issuer Address of the issuing institution
     * @return Array of certificate IDs
     */
    function getCertificatesByIssuer(address issuer) external view returns (uint256[] memory) {
        return issuerCertificates[issuer];
    }

    /**
     * @dev Get certificates for a recipient
     * @param recipient Address of the certificate recipient
     * @return Array of certificate IDs
     */
    function getCertificatesByRecipient(address recipient) external view returns (uint256[] memory) {
        return recipientCertificates[recipient];
    }

    /**
     * @dev Get certificate by ID
     * @param certificateId ID of the certificate
     * @return Certificate data
     */
    function getCertificate(uint256 certificateId) 
        external 
        view 
        certificateExists(certificateId) 
        returns (Certificate memory) 
    {
        return certificates[certificateId];
    }

    /**
     * @dev Get institution details
     * @param institutionAddress Address of the institution
     * @return Institution data
     */
    function getInstitution(address institutionAddress) external view returns (Institution memory) {
        return institutions[institutionAddress];
    }

    /**
     * @dev Get contract statistics
     * @return issued Total issued certificates
     * @return revoked Total revoked certificates
     * @return verifications Total verifications
     * @return currentId Current certificate ID counter
     */
    function getStatistics() external view returns (
        uint256 issued,
        uint256 revoked,
        uint256 verifications,
        uint256 currentId
    ) {
        return (
            totalIssuedCertificates,
            totalRevokedCertificates,
            totalVerifications,
            _certificateIds.current()
        );
    }

    /**
     * @dev Pause the contract (emergency function)
     */
    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause the contract
     */
    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }

    /**
     * @dev Check if an address is a registered institution
     * @param institutionAddress Address to check
     * @return Whether the address is a registered and active institution
     */
    function isValidInstitution(address institutionAddress) external view returns (bool) {
        return institutions[institutionAddress].isActive;
    }

    /**
     * @dev Get the current certificate ID counter
     * @return Current certificate ID
     */
    function getCurrentCertificateId() external view returns (uint256) {
        return _certificateIds.current();
    }
}