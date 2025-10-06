# Authenticity Validator for Academia (B.E. Final Year Project)

> 🚧 **Project Status: In Progress** &nbsp;•&nbsp; 🎓 _Bachelor of Engineering Final Year Capstone_

This repository hosts **Bramha**, an academic certificate authenticity validator that blends blockchain, OCR, and AI to help universities, employers, and students verify credentials with confidence. The project is being developed as part of a Bachelor of Engineering final year capstone and will continue to evolve through the 2025 academic cycle.

---

## 🧭 Vision & Goals

- Deliver a trustworthy pipeline for issuing, storing, and validating academic certificates.
- Demonstrate practical integrations of **Solidity smart contracts**, **NestJS backend**, **Next.js frontend**, and **AI-powered OCR** services.
- Provide a modular architecture that can be extended into institutional pilot deployments after the capstone phase.

---

## 📦 Repository Layout

```
.
├── backend/              # NestJS API (certificate issuance, verification, auth)
├── contracts/            # Solidity smart contracts + Hardhat tooling
├── docs/                 # Design notes, architecture diagrams, presentation assets
├── easyocr-backend/      # Python/EasyOCR microservice for document analysis
├── frontend/             # Production Next.js web app (student/employer portals)
├── frontend-simple/      # Lightweight static demo used for early UI testing
├── ocr-service/          # Experimental OCR / ML experiments
├── scripts/              # Automation, deployment helpers, demo scripts
├── docker-compose.yml    # Local orchestration for core services
├── PROJECT_STATUS.md     # Detailed implementation tracker (kept up to date)
└── README.md             # You are here ✨
```

> 📌 _Why two frontends?_ `frontend/` targets the final Next.js experience, while `frontend-simple/` remains as a quick demo harness that helped the team validate OCR flows during ideation.

---

## 📈 Current Progress Snapshot

| Track | Status | Notes |
|-------|--------|-------|
| Repository setup & baseline docs | ✅ Complete | Initial scaffolding, coding standards, CI stubs |
| Smart contracts | 🚧 In Progress | Certificate registry on Hardhat; polishing test coverage |
| Backend API | 🚧 In Progress | NestJS modules for certificates, auth, and blockchain adapters |
| Frontend (Next.js) | 🚧 In Progress | Dashboard shells, verification flows, design system wiring |
| OCR & AI services | ✅ Prototype | EasyOCR microservice running locally with sample flows |
| DevOps & deployments | ⏳ Planned | Docker compose works locally; cloud pipelines scheduled next milestone |

For a task-by-task breakdown, check [`PROJECT_STATUS.md`](PROJECT_STATUS.md).

---

## 🛠️ Tech Stack (Planned vs. Prototype)

| Layer | Stack | Status |
|-------|-------|--------|
| Frontend | Next.js 14 • React 18 • TypeScript • TailwindCSS | Scaffolded, evolving |
| Backend | NestJS • PostgreSQL • Prisma • REST/GraphQL | Core modules under development |
| Blockchain | Solidity • Hardhat • Ethers.js | Contract drafts available |
| OCR/AI | EasyOCR • OpenCV • Python 3.10 | Prototype service live in `easyocr-backend/` |
| Storage | IPFS (js-ipfs) • S3-compatible buckets | Integration stubs created |
| DevOps | Docker • GitHub Actions (planned) | Local compose verified |

---

## 🚀 Getting Started (Developer Preview)

> 🔑 _The project is in active development. Expect breaking changes and manual setup steps._

### 1. Clone the repository

```bash
git clone https://github.com/Abhicyber-code/Authenticity-Validator-for-Academia.git
cd Authenticity-Validator-for-Academia
```

### 2. Provision core services (optional snapshot)

```bash
cp .env.example .env
docker-compose up -d
```

### 3. Install workspace dependencies

```bash
npm install          # root tooling
cd backend    && npm install
cd ../frontend && npm install
cd ../contracts && npm install
```

### 4. Run the current demo frontend

```bash
cd frontend-simple/public
npm install --global serve
serve .  # or use the provided Node server in frontend-simple/
```

### 5. (Optional) Launch EasyOCR microservice

```bash
cd easyocr-backend
python -m venv venv
venv\Scripts\activate  # PowerShell
pip install -r requirements.txt
python app.py
```

> 🧪 Integration between the NestJS API, smart contracts, and OCR service is underway. Track the latest wiring updates in [`PROJECT_STATUS.md`](PROJECT_STATUS.md).

---

## 🗺️ Roadmap (Milestone Highlights)

1. **Milestone 1 – Core Verification Loop (Oct 2025)**
   - Smart contract deployment on local Hardhat network
   - Basic NestJS APIs for certificate issuance & verification
   - Next.js verification UI hitting mocked endpoints

2. **Milestone 2 – OCR + Blockchain Bridge (Nov 2025)**
   - Seamless flow from OCR extraction to blockchain hash generation
   - IPFS integration for certificate storage
   - Role-based dashboards (student/university)

3. **Milestone 3 – Production Hardening (Dec 2025)**
   - Security review, audit logging, and performance tuning
   - CI/CD on GitHub Actions
   - Deployment rehearsal on preferred cloud stack

---

## 🤝 Contributing

While the project is primarily driven by the capstone team, external feedback is welcome. Please:

1. Review the [CONTRIBUTING.md](CONTRIBUTING.md) guidelines.
2. Open a GitHub Issue describing the idea or bug.
3. Share context about academic or industry use cases—this informs the final presentation.

---

## 📣 Communication & Support

- **Primary Maintainer:** Abhijith (GitHub: [@Abhicyber-code](https://github.com/Abhicyber-code))
- **Project Status Updates:** [`PROJECT_STATUS.md`](PROJECT_STATUS.md)
- **Questions:** Please open an issue in this repository.

---

## 📄 License

This repository is released under the [MIT License](LICENSE). Future institutional deployments may adopt additional compliance requirements.

---

_Prepared by the Bramha capstone team — building trustworthy academic credentials, one milestone at a time._