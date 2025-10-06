# Bramha API Documentation

## Overview

The Bramha API provides a comprehensive set of endpoints for managing academic certificates, institutions, users, and verification processes. The API follows RESTful principles and includes both REST and GraphQL endpoints.

## Base URLs

- **Development**: `http://localhost:4000/api/v1`
- **Production**: `https://api.bramha.dev/api/v1`
- **GraphQL**: `http://localhost:4000/graphql`

## Authentication

### JWT Token Authentication

All authenticated endpoints require a Bearer token in the Authorization header:

```http
Authorization: Bearer <jwt_token>
```

### Obtaining a Token

```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expires_in": 3600,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "institution",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

## Error Handling

The API uses standard HTTP status codes and returns error responses in the following format:

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request",
  "details": [
    {
      "field": "email",
      "message": "email must be a valid email"
    }
  ],
  "timestamp": "2024-01-01T12:00:00.000Z",
  "path": "/api/v1/auth/register"
}
```

### Common Status Codes

- `200` - OK
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `422` - Unprocessable Entity
- `429` - Too Many Requests
- `500` - Internal Server Error

## Endpoints

### Authentication

#### Register User
```http
POST /auth/register
```

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@university.edu",
  "password": "securePassword123",
  "role": "institution",
  "institutionId": "uuid-of-institution"
}
```

#### Login
```http
POST /auth/login
```

#### Refresh Token
```http
POST /auth/refresh
```

#### Logout
```http
POST /auth/logout
```

#### Verify Email
```http
POST /auth/verify-email
```

#### Reset Password
```http
POST /auth/reset-password
```

### Certificates

#### Issue Certificate
```http
POST /certificates
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Form Data:**
- `file`: Certificate document (PDF, JPG, PNG)
- `title`: Certificate title
- `type`: Certificate type (degree, diploma, certificate, etc.)
- `studentName`: Name of the student
- `studentId`: Student ID (optional)
- `courseName`: Course name
- `courseCode`: Course code (optional)
- `grade`: Grade achieved (optional)
- `cgpa`: CGPA (optional)
- `issueDate`: Issue date (ISO 8601)
- `completionDate`: Completion date (optional)
- `expiryDate`: Expiry date (optional)
- `metadata`: Additional metadata (JSON)

**Response:**
```json
{
  "id": "uuid",
  "title": "Bachelor of Science in Computer Science",
  "type": "degree",
  "status": "issued",
  "documentHash": "0x1234567890abcdef...",
  "ipfsHash": "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
  "blockchainTxHash": "0xabcdef1234567890...",
  "studentName": "Alice Smith",
  "courseName": "Computer Science",
  "grade": "A",
  "issueDate": "2024-05-15T00:00:00.000Z",
  "qrCodeData": "https://bramha.dev/verify/0x1234...",
  "verificationUrl": "https://bramha.dev/verify/0x1234...",
  "createdAt": "2024-01-01T12:00:00.000Z"
}
```

#### Get Certificates
```http
GET /certificates?page=1&limit=10&status=issued&type=degree
Authorization: Bearer <token>
```

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 100)
- `status`: Filter by status (draft, issued, revoked, expired)
- `type`: Filter by type
- `search`: Search in title, student name, course name
- `sortBy`: Sort field (createdAt, issueDate, title)
- `sortOrder`: Sort order (asc, desc)

#### Get Certificate by ID
```http
GET /certificates/:id
Authorization: Bearer <token>
```

#### Verify Certificate
```http
GET /certificates/verify/:hash
```

**Response:**
```json
{
  "isValid": true,
  "certificate": {
    "id": "uuid",
    "title": "Bachelor of Science",
    "studentName": "Alice Smith",
    "issueDate": "2024-05-15T00:00:00.000Z",
    "institution": {
      "name": "Example University",
      "domain": "example.edu"
    }
  },
  "blockchainProof": {
    "transactionHash": "0xabc...",
    "blockNumber": 12345,
    "timestamp": "2024-01-01T12:00:00.000Z",
    "networkName": "localhost"
  },
  "fraudAnalysis": {
    "riskScore": 0.1,
    "riskLevel": "low",
    "anomalies": []
  },
  "verificationCount": 5,
  "lastVerified": "2024-01-01T12:00:00.000Z"
}
```

#### Revoke Certificate
```http
PATCH /certificates/:id/revoke
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "reason": "Student expelled for academic misconduct"
}
```

#### Generate QR Code
```http
GET /certificates/:id/qr
Authorization: Bearer <token>
```

**Response:**
```json
{
  "qrCodeImage": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "qrCodeData": "https://bramha.dev/verify/0x1234...",
  "format": "png",
  "size": 256
}
```

### Institutions

#### Register Institution
```http
POST /institutions
Authorization: Bearer <admin_token>
```

**Request Body:**
```json
{
  "name": "Example University",
  "domain": "example.edu",
  "registrationNumber": "UNIV123456",
  "type": "university",
  "description": "A leading institution in higher education",
  "website": "https://example.edu",
  "email": "admin@example.edu",
  "phone": "+1-555-0123",
  "address": "123 University Ave",
  "city": "Academic City",
  "state": "Educational State",
  "country": "Academic Country",
  "postalCode": "12345",
  "walletAddress": "0x1234567890abcdef...",
  "publicKey": "-----BEGIN PUBLIC KEY-----\n...",
  "accreditationBody": "Higher Education Commission",
  "accreditationNumber": "ACC123456"
}
```

#### Get Institutions
```http
GET /institutions?page=1&limit=10&status=active
Authorization: Bearer <token>
```

#### Get Institution by ID
```http
GET /institutions/:id
Authorization: Bearer <token>
```

#### Update Institution
```http
PATCH /institutions/:id
Authorization: Bearer <admin_token>
```

#### Verify Institution
```http
PATCH /institutions/:id/verify
Authorization: Bearer <admin_token>
```

### Users

#### Get Users
```http
GET /users?page=1&limit=10&role=student
Authorization: Bearer <admin_token>
```

#### Get User Profile
```http
GET /users/profile
Authorization: Bearer <token>
```

#### Update User Profile
```http
PATCH /users/profile
Authorization: Bearer <token>
```

#### Change Password
```http
PATCH /users/change-password
Authorization: Bearer <token>
```

### Verification Logs

#### Get Verification Logs
```http
GET /verification-logs?certificateId=uuid&page=1&limit=10
Authorization: Bearer <token>
```

#### Record Verification
```http
POST /verification-logs
Authorization: Bearer <token>
```

### OCR & Fraud Detection

#### Extract Text from Document
```http
POST /ocr/extract
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Form Data:**
- `file`: Document file (PDF, JPG, PNG)

**Response:**
```json
{
  "file_id": "uuid",
  "filename": "certificate.pdf",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "ocr_results": {
    "text_blocks": [
      {
        "text": "Bachelor of Science",
        "confidence": 0.95,
        "bbox": {
          "x1": 100,
          "y1": 50,
          "x2": 300,
          "y2": 80
        }
      }
    ],
    "full_text": "Bachelor of Science in Computer Science...",
    "confidence_score": 0.87,
    "total_blocks": 15
  },
  "entities": {
    "entities": {
      "PERSON": ["Alice Smith"],
      "ORG": ["Example University"],
      "DATE": ["May 2024"]
    }
  },
  "fraud_analysis": {
    "anomalies": [],
    "risk_score": 0.1,
    "risk_level": "low",
    "total_anomalies": 0
  }
}
```

#### Verify Document Anomalies
```http
POST /ocr/verify-anomaly
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "text": "Bachelor of Science in Computer Science awarded to Alice Smith..."
}
```

### Analytics

#### Get Dashboard Statistics
```http
GET /analytics/dashboard
Authorization: Bearer <token>
```

**Response:**
```json
{
  "totalCertificates": 1250,
  "totalVerifications": 3420,
  "totalInstitutions": 45,
  "totalUsers": 2890,
  "recentActivity": [
    {
      "type": "certificate_issued",
      "timestamp": "2024-01-01T12:00:00.000Z",
      "details": {
        "certificateId": "uuid",
        "studentName": "Alice Smith"
      }
    }
  ],
  "verificationTrends": {
    "daily": [
      { "date": "2024-01-01", "count": 45 },
      { "date": "2024-01-02", "count": 67 }
    ]
  },
  "fraudDetectionStats": {
    "totalScanned": 1250,
    "highRisk": 12,
    "mediumRisk": 45,
    "lowRisk": 1193
  }
}
```

#### Get Institution Analytics
```http
GET /analytics/institution/:id
Authorization: Bearer <token>
```

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **General endpoints**: 100 requests per 15 minutes per IP
- **Authentication endpoints**: 5 requests per 15 minutes per IP
- **File upload endpoints**: 10 requests per 15 minutes per user

Rate limit headers are included in responses:
```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

## GraphQL API

### Schema Overview

```graphql
type Query {
  certificates(filters: CertificateFilters, pagination: PaginationInput): CertificatePage
  certificate(id: ID!): Certificate
  verifyCertificate(hash: String!): VerificationResult
  institutions(filters: InstitutionFilters, pagination: PaginationInput): InstitutionPage
  users(filters: UserFilters, pagination: PaginationInput): UserPage
  analytics: AnalyticsData
}

type Mutation {
  issueCertificate(input: IssueCertificateInput!): Certificate
  revokeCertificate(id: ID!, reason: String!): Certificate
  registerInstitution(input: RegisterInstitutionInput!): Institution
  updateUserProfile(input: UpdateUserInput!): User
}

type Subscription {
  certificateIssued(institutionId: ID): Certificate
  verificationPerformed(certificateId: ID): VerificationLog
}
```

### Example Queries

#### Get Certificates with Institution Data
```graphql
query GetCertificates($filters: CertificateFilters!) {
  certificates(filters: $filters) {
    items {
      id
      title
      studentName
      status
      issueDate
      institution {
        name
        domain
      }
      verificationCount
    }
    totalCount
    hasNextPage
  }
}
```

#### Verify Certificate
```graphql
query VerifyCertificate($hash: String!) {
  verifyCertificate(hash: $hash) {
    isValid
    certificate {
      title
      studentName
      issueDate
      institution {
        name
      }
    }
    blockchainProof {
      transactionHash
      blockNumber
    }
    fraudAnalysis {
      riskLevel
      riskScore
    }
  }
}
```

## Webhooks

Bramha supports webhooks for real-time notifications:

### Webhook Events

- `certificate.issued`
- `certificate.revoked`
- `certificate.verified`
- `institution.registered`
- `institution.verified`
- `fraud.detected`

### Webhook Configuration

```http
POST /webhooks
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "url": "https://your-app.com/webhooks/bramha",
  "events": ["certificate.issued", "certificate.verified"],
  "secret": "your-webhook-secret",
  "active": true
}
```

### Webhook Payload Example

```json
{
  "event": "certificate.issued",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "data": {
    "certificate": {
      "id": "uuid",
      "title": "Bachelor of Science",
      "studentName": "Alice Smith",
      "documentHash": "0x1234...",
      "institutionId": "uuid"
    }
  },
  "signature": "sha256=abcdef1234567890..."
}
```

## SDKs and Libraries

### JavaScript/TypeScript SDK

```bash
npm install @bramha/sdk
```

```typescript
import { BramhaClient } from '@bramha/sdk';

const client = new BramhaClient({
  apiUrl: 'https://api.bramha.dev',
  apiKey: 'your-api-key'
});

// Issue a certificate
const certificate = await client.certificates.issue({
  title: 'Bachelor of Science',
  studentName: 'Alice Smith',
  file: fileBuffer
});

// Verify a certificate
const verification = await client.certificates.verify(documentHash);
```

### Python SDK

```bash
pip install bramha-sdk
```

```python
from bramha import BramhaClient

client = BramhaClient(
    api_url='https://api.bramha.dev',
    api_key='your-api-key'
)

# Issue a certificate
certificate = client.certificates.issue(
    title='Bachelor of Science',
    student_name='Alice Smith',
    file=file_bytes
)

# Verify a certificate
verification = client.certificates.verify(document_hash)
```

## Testing

### Postman Collection

A complete Postman collection is available at:
`https://api.bramha.dev/postman/collection.json`

### Test Environment

- **Base URL**: `https://api-staging.bramha.dev`
- **Test Credentials**:
  - Admin: `admin@bramha.dev` / `testpassword123`
  - Institution: `test@university.edu` / `testpassword123`
  - Student: `student@university.edu` / `testpassword123`

## Support

For API support and questions:

- **Documentation**: https://docs.bramha.dev
- **Email**: api-support@bramha.dev
- **Discord**: https://discord.gg/bramha
- **GitHub Issues**: https://github.com/bramha-org/bramha/issues