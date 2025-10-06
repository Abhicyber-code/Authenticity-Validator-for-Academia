import { expect } from "chai";
import { ethers } from "hardhat";
import { CertificateRegistry } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("CertificateRegistry", function () {
  let certificateRegistry: CertificateRegistry;
  let owner: SignerWithAddress;
  let institution1: SignerWithAddress;
  let institution2: SignerWithAddress;
  let student1: SignerWithAddress;
  let student2: SignerWithAddress;
  let verifier: SignerWithAddress;

  const ADMIN_ROLE = ethers.keccak256(ethers.toUtf8Bytes("ADMIN_ROLE"));
  const ISSUER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("ISSUER_ROLE"));
  const VERIFIER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("VERIFIER_ROLE"));

  beforeEach(async function () {
    [owner, institution1, institution2, student1, student2, verifier] = await ethers.getSigners();

    const CertificateRegistry = await ethers.getContractFactory("CertificateRegistry");
    certificateRegistry = await CertificateRegistry.deploy();
    await certificateRegistry.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await certificateRegistry.hasRole(ADMIN_ROLE, owner.address)).to.be.true;
    });

    it("Should initialize with zero certificates", async function () {
      const stats = await certificateRegistry.getStatistics();
      expect(stats.issued).to.equal(0);
      expect(stats.revoked).to.equal(0);
      expect(stats.verifications).to.equal(0);
      expect(stats.currentId).to.equal(0);
    });
  });

  describe("Institution Management", function () {
    it("Should register a new institution", async function () {
      const institutionData = {
        name: "Test University",
        domain: "test.edu",
        publicKey: "test-public-key",
        metadata: JSON.stringify({ type: "University", location: "Test City" })
      };

      await certificateRegistry.registerInstitution(
        institution1.address,
        institutionData.name,
        institutionData.domain,
        institutionData.publicKey,
        institutionData.metadata
      );

      const institution = await certificateRegistry.getInstitution(institution1.address);
      expect(institution.name).to.equal(institutionData.name);
      expect(institution.domain).to.equal(institutionData.domain);
      expect(institution.isActive).to.be.true;
      expect(await certificateRegistry.hasRole(ISSUER_ROLE, institution1.address)).to.be.true;
    });

    it("Should not allow non-admin to register institution", async function () {
      await expect(
        certificateRegistry.connect(institution1).registerInstitution(
          institution2.address,
          "Test University",
          "test.edu",
          "test-key",
          "{}"
        )
      ).to.be.revertedWith("AccessControl:");
    });

    it("Should update institution status", async function () {
      // Register institution first
      await certificateRegistry.registerInstitution(
        institution1.address,
        "Test University",
        "test.edu",
        "test-key",
        "{}"
      );

      // Deactivate institution
      await certificateRegistry.updateInstitutionStatus(institution1.address, false);
      
      const institution = await certificateRegistry.getInstitution(institution1.address);
      expect(institution.isActive).to.be.false;
      expect(await certificateRegistry.hasRole(ISSUER_ROLE, institution1.address)).to.be.false;
    });

    it("Should emit InstitutionRegistered event", async function () {
      await expect(
        certificateRegistry.registerInstitution(
          institution1.address,
          "Test University",
          "test.edu",
          "test-key",
          "{}"
        )
      ).to.emit(certificateRegistry, "InstitutionRegistered")
       .withArgs(institution1.address, "Test University", "test.edu");
    });
  });

  describe("Certificate Issuance", function () {
    beforeEach(async function () {
      // Register institution
      await certificateRegistry.registerInstitution(
        institution1.address,
        "Test University",
        "test.edu",
        "test-key",
        "{}"
      );
    });

    it("Should issue a new certificate", async function () {
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("test document"));
      const ipfsHash = "QmTestHash123";
      const metadata = JSON.stringify({
        studentName: "John Doe",
        degree: "Bachelor of Science",
        major: "Computer Science",
        graduationDate: "2024-05-15"
      });

      const tx = await certificateRegistry.connect(institution1).issueCertificate(
        documentHash,
        ipfsHash,
        student1.address,
        0, // No expiration
        metadata
      );

      await expect(tx)
        .to.emit(certificateRegistry, "CertificateIssued")
        .withArgs(1, documentHash, institution1.address, student1.address, ipfsHash);

      const certificate = await certificateRegistry.getCertificate(1);
      expect(certificate.documentHash).to.equal(documentHash);
      expect(certificate.ipfsHash).to.equal(ipfsHash);
      expect(certificate.issuer).to.equal(institution1.address);
      expect(certificate.recipient).to.equal(student1.address);
      expect(certificate.isRevoked).to.be.false;
      expect(certificate.metadata).to.equal(metadata);
    });

    it("Should not allow duplicate certificate hashes", async function () {
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("test document"));
      const ipfsHash = "QmTestHash123";

      await certificateRegistry.connect(institution1).issueCertificate(
        documentHash,
        ipfsHash,
        student1.address,
        0,
        "{}"
      );

      await expect(
        certificateRegistry.connect(institution1).issueCertificate(
          documentHash,
          "QmDifferentHash",
          student2.address,
          0,
          "{}"
        )
      ).to.be.revertedWith("Certificate already exists");
    });

    it("Should not allow inactive institutions to issue certificates", async function () {
      // Deactivate institution
      await certificateRegistry.updateInstitutionStatus(institution1.address, false);

      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("test document"));
      
      await expect(
        certificateRegistry.connect(institution1).issueCertificate(
          documentHash,
          "QmTestHash123",
          student1.address,
          0,
          "{}"
        )
      ).to.be.revertedWith("Institution not active");
    });

    it("Should handle certificate expiration", async function () {
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("test document"));
      const futureTimestamp = Math.floor(Date.now() / 1000) + 86400; // 1 day from now

      await certificateRegistry.connect(institution1).issueCertificate(
        documentHash,
        "QmTestHash123",
        student1.address,
        futureTimestamp,
        "{}"
      );

      const certificate = await certificateRegistry.getCertificate(1);
      expect(certificate.expiresAt).to.equal(futureTimestamp);
    });

    it("Should not allow past expiration dates", async function () {
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("test document"));
      const pastTimestamp = Math.floor(Date.now() / 1000) - 86400; // 1 day ago

      await expect(
        certificateRegistry.connect(institution1).issueCertificate(
          documentHash,
          "QmTestHash123",
          student1.address,
          pastTimestamp,
          "{}"
        )
      ).to.be.revertedWith("Invalid expiration time");
    });
  });

  describe("Certificate Verification", function () {
    let documentHash: string;
    let certificateId: number;

    beforeEach(async function () {
      // Register institution and issue certificate
      await certificateRegistry.registerInstitution(
        institution1.address,
        "Test University",
        "test.edu",
        "test-key",
        "{}"
      );

      documentHash = ethers.keccak256(ethers.toUtf8Bytes("test document"));
      await certificateRegistry.connect(institution1).issueCertificate(
        documentHash,
        "QmTestHash123",
        student1.address,
        0,
        "{}"
      );
      certificateId = 1;
    });

    it("Should verify a valid certificate", async function () {
      const [certId, isValid, certificate] = await certificateRegistry.verifyCertificate(documentHash);
      
      expect(certId).to.equal(certificateId);
      expect(isValid).to.be.true;
      expect(certificate.documentHash).to.equal(documentHash);
      expect(certificate.issuer).to.equal(institution1.address);
      expect(certificate.recipient).to.equal(student1.address);
    });

    it("Should return false for non-existent certificate", async function () {
      const nonExistentHash = ethers.keccak256(ethers.toUtf8Bytes("non-existent"));
      const [certId, isValid] = await certificateRegistry.verifyCertificate(nonExistentHash);
      
      expect(certId).to.equal(0);
      expect(isValid).to.be.false;
    });

    it("Should record verification events", async function () {
      await expect(
        certificateRegistry.connect(verifier).recordVerification(documentHash)
      ).to.emit(certificateRegistry, "CertificateVerified")
       .withArgs(certificateId, documentHash, verifier.address);

      const stats = await certificateRegistry.getStatistics();
      expect(stats.verifications).to.equal(1);
    });
  });

  describe("Certificate Revocation", function () {
    let documentHash: string;
    let certificateId: number;

    beforeEach(async function () {
      // Register institution and issue certificate
      await certificateRegistry.registerInstitution(
        institution1.address,
        "Test University",
        "test.edu",
        "test-key",
        "{}"
      );

      documentHash = ethers.keccak256(ethers.toUtf8Bytes("test document"));
      await certificateRegistry.connect(institution1).issueCertificate(
        documentHash,
        "QmTestHash123",
        student1.address,
        0,
        "{}"
      );
      certificateId = 1;
    });

    it("Should allow issuer to revoke certificate", async function () {
      const reason = "Student expelled";
      
      await expect(
        certificateRegistry.connect(institution1).revokeCertificate(certificateId, reason)
      ).to.emit(certificateRegistry, "CertificateRevoked")
       .withArgs(certificateId, documentHash, institution1.address);

      const certificate = await certificateRegistry.getCertificate(certificateId);
      expect(certificate.isRevoked).to.be.true;
      expect(certificate.revokedAt).to.be.greaterThan(0);

      // Verification should now return false
      const [, isValid] = await certificateRegistry.verifyCertificate(documentHash);
      expect(isValid).to.be.false;
    });

    it("Should allow admin to revoke certificate", async function () {
      const reason = "Administrative action";
      
      await certificateRegistry.connect(owner).revokeCertificate(certificateId, reason);
      
      const certificate = await certificateRegistry.getCertificate(certificateId);
      expect(certificate.isRevoked).to.be.true;
    });

    it("Should not allow unauthorized revocation", async function () {
      await expect(
        certificateRegistry.connect(student1).revokeCertificate(certificateId, "Unauthorized")
      ).to.be.revertedWith("Not authorized to revoke");
    });

    it("Should not allow double revocation", async function () {
      await certificateRegistry.connect(institution1).revokeCertificate(certificateId, "First revocation");
      
      await expect(
        certificateRegistry.connect(institution1).revokeCertificate(certificateId, "Second revocation")
      ).to.be.revertedWith("Certificate already revoked");
    });
  });

  describe("Query Functions", function () {
    beforeEach(async function () {
      // Register institutions
      await certificateRegistry.registerInstitution(
        institution1.address,
        "University 1",
        "uni1.edu",
        "key1",
        "{}"
      );
      
      await certificateRegistry.registerInstitution(
        institution2.address,
        "University 2",
        "uni2.edu",
        "key2",
        "{}"
      );

      // Issue certificates
      const hash1 = ethers.keccak256(ethers.toUtf8Bytes("document1"));
      const hash2 = ethers.keccak256(ethers.toUtf8Bytes("document2"));
      const hash3 = ethers.keccak256(ethers.toUtf8Bytes("document3"));

      await certificateRegistry.connect(institution1).issueCertificate(
        hash1,
        "QmHash1",
        student1.address,
        0,
        "{}"
      );

      await certificateRegistry.connect(institution1).issueCertificate(
        hash2,
        "QmHash2",
        student1.address,
        0,
        "{}"
      );

      await certificateRegistry.connect(institution2).issueCertificate(
        hash3,
        "QmHash3",
        student2.address,
        0,
        "{}"
      );
    });

    it("Should return certificates by issuer", async function () {
      const institution1Certs = await certificateRegistry.getCertificatesByIssuer(institution1.address);
      const institution2Certs = await certificateRegistry.getCertificatesByIssuer(institution2.address);

      expect(institution1Certs.length).to.equal(2);
      expect(institution2Certs.length).to.equal(1);
      expect(institution1Certs[0]).to.equal(1);
      expect(institution1Certs[1]).to.equal(2);
      expect(institution2Certs[0]).to.equal(3);
    });

    it("Should return certificates by recipient", async function () {
      const student1Certs = await certificateRegistry.getCertificatesByRecipient(student1.address);
      const student2Certs = await certificateRegistry.getCertificatesByRecipient(student2.address);

      expect(student1Certs.length).to.equal(2);
      expect(student2Certs.length).to.equal(1);
    });

    it("Should return correct statistics", async function () {
      const stats = await certificateRegistry.getStatistics();
      
      expect(stats.issued).to.equal(3);
      expect(stats.revoked).to.equal(0);
      expect(stats.currentId).to.equal(3);

      // Revoke one certificate
      await certificateRegistry.connect(institution1).revokeCertificate(1, "Test revocation");
      
      const updatedStats = await certificateRegistry.getStatistics();
      expect(updatedStats.revoked).to.equal(1);
    });
  });

  describe("Access Control", function () {
    it("Should have correct initial roles", async function () {
      expect(await certificateRegistry.hasRole(ADMIN_ROLE, owner.address)).to.be.true;
      expect(await certificateRegistry.hasRole(ISSUER_ROLE, owner.address)).to.be.true;
      expect(await certificateRegistry.hasRole(VERIFIER_ROLE, owner.address)).to.be.true;
    });

    it("Should grant ISSUER_ROLE when registering institution", async function () {
      await certificateRegistry.registerInstitution(
        institution1.address,
        "Test University",
        "test.edu",
        "test-key",
        "{}"
      );

      expect(await certificateRegistry.hasRole(ISSUER_ROLE, institution1.address)).to.be.true;
    });
  });

  describe("Pausable Functionality", function () {
    beforeEach(async function () {
      await certificateRegistry.registerInstitution(
        institution1.address,
        "Test University",
        "test.edu",
        "test-key",
        "{}"
      );
    });

    it("Should pause and unpause contract", async function () {
      await certificateRegistry.pause();
      
      const documentHash = ethers.keccak256(ethers.toUtf8Bytes("test document"));
      
      await expect(
        certificateRegistry.connect(institution1).issueCertificate(
          documentHash,
          "QmTestHash",
          student1.address,
          0,
          "{}"
        )
      ).to.be.revertedWith("Pausable: paused");

      await certificateRegistry.unpause();
      
      // Should work after unpausing
      await certificateRegistry.connect(institution1).issueCertificate(
        documentHash,
        "QmTestHash",
        student1.address,
        0,
        "{}"
      );
    });

    it("Should not allow non-admin to pause", async function () {
      await expect(
        certificateRegistry.connect(institution1).pause()
      ).to.be.revertedWith("AccessControl:");
    });
  });
});