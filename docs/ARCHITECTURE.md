# Bramha Architecture Documentation

## Overview

Bramha is a comprehensive academic certificate authenticity validator that combines blockchain technology, AI-powered fraud detection, and modern web technologies to provide a secure, transparent, and efficient certificate verification system.

## System Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        FE[React/Next.js Frontend]
        PWA[Progressive Web App]
        MB[Mobile App]
    end
    
    subgraph "API Gateway"
        GW[API Gateway/Load Balancer]
    end
    
    subgraph "Application Layer"
        API[NestJS Backend API]
        GQL[GraphQL Endpoint]
        WS[WebSocket Server]
        OCR[OCR Microservice]
    end
    
    subgraph "Business Logic"
        AUTH[Authentication Service]
        CERT[Certificate Service]
        VER[Verification Service]
        INST[Institution Service]
        NOTIF[Notification Service]
    end
    
    subgraph "External Services"
        BC[Blockchain Network]
        IPFS[IPFS Network]
        EMAIL[Email Service]
    end
    
    subgraph "Data Layer"
        PG[(PostgreSQL)]
        REDIS[(Redis Cache)]
        FILES[File Storage]
    end
    
    subgraph "AI/ML Layer"
        OCR_AI[EasyOCR Engine]
        NER[Named Entity Recognition]
        FRAUD[Fraud Detection Model]
    end
    
    subgraph "Monitoring"
        LOGS[Logging System]
        METRICS[Metrics Collection]
        ALERTS[Alert System]
    end
    
    FE --> GW
    PWA --> GW
    MB --> GW
    GW --> API
    GW --> GQL
    GW --> WS
    
    API --> AUTH
    API --> CERT
    API --> VER
    API --> INST
    API --> NOTIF
    API --> OCR
    
    OCR --> OCR_AI
    OCR --> NER
    OCR --> FRAUD
    
    CERT --> BC
    CERT --> IPFS
    VER --> BC
    VER --> IPFS
    
    AUTH --> PG
    CERT --> PG
    VER --> PG
    INST --> PG
    
    API --> REDIS
    OCR --> REDIS
    
    NOTIF --> EMAIL
    
    API --> LOGS
    OCR --> LOGS
    API --> METRICS
    OCR --> METRICS
```

## Component Architecture

### Frontend (React/Next.js)

The frontend is built using Next.js 14 with the App Router, providing:

- **Server-Side Rendering (SSR)** for improved SEO and performance
- **Client-Side Routing** for smooth navigation
- **Progressive Web App (PWA)** capabilities
- **Responsive Design** for desktop, tablet, and mobile devices

#### Key Frontend Components:

1. **Authentication System**
   - Login/Logout functionality
   - Role-based access control
   - JWT token management
   - Multi-factor authentication support

2. **Dashboard Interfaces**
   - University portal for certificate issuance
   - Employer portal for verification
   - Student portal for viewing certificates
   - Admin dashboard for system management

3. **Certificate Management**
   - Certificate upload and issuance
   - Bulk certificate processing
   - Certificate revocation
   - QR code generation

4. **Verification System**
   - QR code scanning
   - Document hash verification
   - Blockchain proof display
   - Fraud detection results

### Backend (NestJS)

The backend API is built using NestJS, providing:

- **RESTful APIs** for standard operations
- **GraphQL** for flexible data querying
- **WebSocket** support for real-time features
- **Microservices** architecture for scalability

#### Core Backend Services:

1. **Authentication Service**
   ```typescript
   @Injectable()
   export class AuthService {
     async login(credentials: LoginDto): Promise<TokenResponse>
     async register(userData: RegisterDto): Promise<User>
     async refreshToken(token: string): Promise<TokenResponse>
     async logout(userId: string): Promise<void>
   }
   ```

2. **Certificate Service**
   ```typescript
   @Injectable()
   export class CertificateService {
     async issueCertificate(data: IssueCertificateDto): Promise<Certificate>
     async verifyCertificate(hash: string): Promise<VerificationResult>
     async revokeCertificate(id: string, reason: string): Promise<void>
     async getCertificates(filters: CertificateFilters): Promise<Certificate[]>
   }
   ```

3. **Blockchain Service**
   ```typescript
   @Injectable()
   export class BlockchainService {
     async deployContract(): Promise<string>
     async storeCertificateHash(hash: string, metadata: any): Promise<string>
     async verifyCertificateOnChain(hash: string): Promise<BlockchainVerification>
     async revokeCertificateOnChain(hash: string): Promise<string>
   }
   ```

### Smart Contracts (Solidity)

The blockchain layer uses Ethereum-compatible smart contracts:

#### CertificateRegistry Contract

```solidity
contract CertificateRegistry {
    struct Certificate {
        bytes32 documentHash;
        string ipfsHash;
        address issuer;
        address recipient;
        uint256 issuedAt;
        uint256 expiresAt;
        bool isRevoked;
        string metadata;
    }
    
    mapping(bytes32 => Certificate) public certificates;
    mapping(address => bool) public authorizedIssuers;
    
    function issueCertificate(
        bytes32 documentHash,
        string memory ipfsHash,
        address recipient,
        uint256 expiresAt,
        string memory metadata
    ) external onlyAuthorizedIssuer;
    
    function verifyCertificate(bytes32 documentHash) 
        external view returns (Certificate memory);
    
    function revokeCertificate(bytes32 documentHash, string memory reason) 
        external onlyIssuerOrAdmin;
}
```

### OCR & AI Microservice (Python/Flask)

The AI-powered fraud detection service provides:

#### OCR Processing Pipeline

1. **Image Preprocessing**
   - Noise reduction using OpenCV
   - Skew correction
   - Contrast enhancement
   - Resolution upscaling

2. **Text Extraction**
   - EasyOCR for multi-language support
   - Confidence scoring
   - Bounding box detection
   - Text block identification

3. **Fraud Detection**
   - Named Entity Recognition (NER)
   - Semantic consistency analysis
   - Template matching
   - Anomaly scoring

```python
class FraudDetector:
    def __init__(self):
        self.ner_model = pipeline("ner", model="dbmdz/bert-large-cased-finetuned-conll03-english")
        
    def detect_anomalies(self, text: str, entities: Dict) -> Dict:
        anomalies = []
        risk_score = 0.0
        
        # Pattern-based detection
        fraud_patterns = [
            (r'fake|forged|counterfeit', 'Explicit fraud terminology'),
            (r'xerox|photocopy|duplicate', 'Potential duplicate reference'),
        ]
        
        # Entity consistency checks
        if not entities.get('PERSON'):
            anomalies.append({
                'type': 'missing_entity',
                'description': 'No person names detected',
                'severity': 'medium'
            })
            
        return {
            'anomalies': anomalies,
            'risk_score': min(risk_score, 1.0),
            'risk_level': self._calculate_risk_level(risk_score)
        }
```

### Data Layer

#### PostgreSQL Database Schema

```sql
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role_enum DEFAULT 'student',
    status user_status_enum DEFAULT 'pending',
    institution_id UUID REFERENCES institutions(id),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Certificates table
CREATE TABLE certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    type certificate_type_enum DEFAULT 'certificate',
    status certificate_status_enum DEFAULT 'draft',
    document_hash VARCHAR(66) UNIQUE NOT NULL,
    ipfs_hash VARCHAR(255) NOT NULL,
    blockchain_tx_hash VARCHAR(66),
    issuer_id UUID REFERENCES users(id),
    recipient_id UUID REFERENCES users(id),
    institution_id UUID REFERENCES institutions(id),
    ocr_data JSONB,
    fraud_analysis JSONB,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Redis Caching Strategy

- **Session Storage**: User authentication tokens
- **API Response Caching**: Frequently accessed data
- **Rate Limiting**: API request throttling
- **Real-time Data**: WebSocket connection state

### IPFS Integration

IPFS (InterPlanetary File System) is used for decentralized file storage:

```typescript
@Injectable()
export class IpfsService {
  private ipfs: IPFSHTTPClient;
  
  async uploadFile(file: Buffer, filename: string): Promise<string> {
    const result = await this.ipfs.add({
      path: filename,
      content: file
    });
    return result.cid.toString();
  }
  
  async getFile(hash: string): Promise<Buffer> {
    const chunks = [];
    for await (const chunk of this.ipfs.cat(hash)) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
}
```

## Security Architecture

### Authentication & Authorization

1. **JWT-based Authentication**
   - Access tokens (short-lived)
   - Refresh tokens (longer-lived)
   - Token rotation on refresh

2. **Role-Based Access Control (RBAC)**
   - Admin: System management
   - Institution: Certificate issuance
   - Employer: Certificate verification
   - Student: Certificate viewing

3. **Multi-Factor Authentication (MFA)**
   - SMS-based verification
   - Email-based verification
   - TOTP support

### Data Security

1. **Encryption**
   - TLS 1.3 for data in transit
   - AES-256 for data at rest
   - bcrypt for password hashing

2. **API Security**
   - Rate limiting
   - CORS configuration
   - Input validation
   - SQL injection prevention

3. **Blockchain Security**
   - Private key management
   - Smart contract auditing
   - Multi-signature wallets

## Deployment Architecture

### Development Environment

```yaml
# docker-compose.yml
version: '3.8'
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: bramha
      POSTGRES_USER: bramha
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
  
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
  
  ipfs:
    image: ipfs/kubo:latest
    ports:
      - "4001:4001"
      - "5001:5001"
      - "8080:8080"
  
  hardhat:
    build: ./contracts
    ports:
      - "8545:8545"
```

### Production Environment

1. **Container Orchestration**: Kubernetes
2. **Load Balancing**: NGINX/HAProxy
3. **Database**: Managed PostgreSQL (AWS RDS/Google Cloud SQL)
4. **Caching**: Managed Redis (AWS ElastiCache/Google Memorystore)
5. **File Storage**: AWS S3/Google Cloud Storage
6. **Monitoring**: Prometheus + Grafana
7. **Logging**: ELK Stack (Elasticsearch, Logstash, Kibana)

### Scalability Considerations

1. **Horizontal Scaling**
   - Stateless application design
   - Database read replicas
   - Redis clustering

2. **Vertical Scaling**
   - Resource optimization
   - Connection pooling
   - Query optimization

3. **Caching Strategy**
   - Application-level caching
   - Database query caching
   - CDN for static assets

## Integration Points

### External Services

1. **Email Service**: SendGrid/AWS SES
2. **SMS Service**: Twilio/AWS SNS
3. **Storage**: AWS S3/Google Cloud Storage
4. **Monitoring**: DataDog/New Relic
5. **Error Tracking**: Sentry

### API Integrations

1. **University Systems**: Student Information Systems
2. **Government APIs**: Verification services
3. **Third-party Verifiers**: Background check services

## Performance Considerations

### Database Optimization

1. **Indexing Strategy**
   ```sql
   CREATE INDEX idx_certificates_hash ON certificates(document_hash);
   CREATE INDEX idx_certificates_status ON certificates(status);
   CREATE INDEX idx_users_email ON users(email);
   CREATE INDEX idx_institutions_domain ON institutions(domain);
   ```

2. **Query Optimization**
   - Use of prepared statements
   - Connection pooling
   - Query result caching

### Frontend Optimization

1. **Code Splitting**: Dynamic imports for route-based splitting
2. **Image Optimization**: Next.js Image component with WebP support
3. **Bundle Optimization**: Tree shaking and minification
4. **Caching**: Service worker for offline functionality

### API Optimization

1. **Response Compression**: GZIP compression
2. **Pagination**: Limit large result sets
3. **Field Selection**: GraphQL for efficient data fetching
4. **Response Caching**: Redis for frequently accessed data

This architecture provides a robust, scalable, and secure foundation for the Bramha certificate verification system, ensuring reliability and performance at scale.