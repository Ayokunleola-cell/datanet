# DataNest — Academic Data Marketplace

A standalone + ResearchForm-integrated marketplace for research datasets.

## Stack
- **Backend**: FastAPI + PostgreSQL + Celery + Redis + MinIO
- **Frontend**: Next.js 14 + Tailwind CSS + Zustand
- **Payments**: Paystack (NGN) + Stripe (USD)
- **Search**: Meilisearch
- **Storage**: S3-compatible (MinIO in dev, Cloudflare R2 in prod)

---

## Quick start (development)

### 1. Clone & configure
```bash
git clone <repo>
cd datanest
cp backend/.env.example backend/.env
# Fill in your Paystack keys in backend/.env
```

### 2. Start all services
```bash
docker compose up -d
```

Services started:
| Service      | Port  | Purpose              |
|--------------|-------|----------------------|
| PostgreSQL   | 5432  | Database             |
| Redis        | 6379  | Celery queue         |
| MinIO        | 9000  | File storage         |
| MinIO UI     | 9001  | Storage console      |
| Meilisearch  | 7700  | Full-text search     |
| FastAPI      | 8000  | Backend API          |
| Celery worker| —     | Async verification   |
| Next.js      | 3000  | Frontend             |

### 3. Run database migrations
```bash
docker compose exec api alembic upgrade head
```

### 4. Create an admin user (optional)
```bash
docker compose exec api python -c "
from datanest.backend.database import SyncSessionLocal
from datanest.backend.models import User
from datanest.backend.auth import hash_password
db = SyncSessionLocal()
user = User(email='admin@datanest.app', full_name='Admin', hashed_password=hash_password('admin123'), role='admin', username='admin')
db.add(user); db.commit()
print('Admin created')
"
```

### 5. Open the app
- **Frontend**: http://localhost:3000
- **API docs**: http://localhost:8000/docs
- **MinIO console**: http://localhost:9001 (minioadmin / minioadmin)
- **Meilisearch**: http://localhost:7700

---

## Production deployment

### Backend (Railway / Render / DigitalOcean)
```bash
# Set all env vars from .env.example in your hosting dashboard
# Deploy with:
uvicorn datanest.backend.main:app --host 0.0.0.0 --port $PORT
```

### Frontend (Vercel)
```bash
cd frontend
vercel --prod
# Set NEXT_PUBLIC_API_URL=https://your-api.railway.app
```

### Celery workers
```bash
celery -A datanest.backend.tasks.celery_app worker --loglevel=info
celery -A datanest.backend.tasks.celery_app beat --loglevel=info
```

---

## Project structure

```
datanest/
├── backend/
│   ├── main.py              # FastAPI app entry
│   ├── models.py            # SQLAlchemy ORM (13 tables)
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── auth.py              # JWT + bcrypt auth
│   ├── config.py            # Settings from env vars
│   ├── database.py          # Async + sync DB engines
│   ├── storage.py           # S3 upload/download/copy
│   ├── verification.py      # Dataset verification pipeline
│   ├── payments.py          # Paystack + Stripe integration
│   ├── wallet.py            # Seller wallet operations
│   ├── tasks.py             # Celery async tasks
│   ├── routers/
│   │   ├── auth.py          # /api/auth/*
│   │   ├── public.py        # /api/market/* (no auth)
│   │   ├── purchases.py     # /api/market/me/*, /download/*
│   │   ├── seller.py        # /api/market/sell/*
│   │   └── admin.py         # /api/admin/market/*
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js App Router pages
│   │   │   ├── page.tsx                    # Homepage
│   │   │   ├── browse/page.tsx             # Dataset browse
│   │   │   ├── datasets/[slug]/page.tsx    # Dataset detail
│   │   │   ├── library/page.tsx            # My library
│   │   │   ├── marketplace/page.tsx        # Portal home
│   │   │   ├── sell/listings/page.tsx      # Seller listings
│   │   │   ├── sell/wallet/page.tsx        # Wallet
│   │   │   ├── sell/verify/page.tsx        # Seller verification
│   │   │   ├── requests/page.tsx           # Data requests
│   │   │   ├── admin/page.tsx              # Admin panel
│   │   │   ├── login/page.tsx              # Login
│   │   │   └── register/page.tsx           # Register
│   │   ├── components/
│   │   │   ├── ui/index.tsx                # Button, Input, Modal, Tabs...
│   │   │   ├── marketplace/
│   │   │   │   ├── DatasetCard.tsx         # Grid card
│   │   │   │   ├── SearchFilters.tsx       # Filter sidebar
│   │   │   │   ├── DataPreview.tsx         # Table preview
│   │   │   │   └── UploadForm.tsx          # 4-step upload wizard
│   │   │   └── layout/
│   │   │       └── Navbar.tsx              # Top nav + portal sidebar
│   │   ├── lib/
│   │   │   ├── api.ts                      # Axios client + all endpoints
│   │   │   └── utils.ts                    # Formatters, constants
│   │   └── store/
│   │       └── auth.ts                     # Zustand auth store
│   ├── tailwind.config.ts
│   ├── next.config.ts
│   ├── tsconfig.json
│   ├── package.json
│   └── Dockerfile
│
├── docker-compose.yml
└── README.md
```

---

## Key features implemented

### Marketplace
- Public browse with search, filters (domain, format, price, country, license, year), pagination
- Dataset detail page with data preview (first 10 rows), schema view, reviews
- Trending, featured, and collections

### Upload & Verification
- Multi-format upload: CSV, XLSX, SAV, JSON, PDF, ZIP, images
- Automated verification pipeline: format check → duplicate detection → completeness → PII scan → auto-score
- Manual review queue for sensitive domains or PII-flagged datasets
- Auto-approve score ≥70, manual review 40–69, auto-reject <40

### Payments & Wallet
- Paystack integration for NGN payments
- Stripe integration for USD payments
- 15% platform fee, seller keeps 85%
- 7-day earnings hold, then available for withdrawal
- Bank transfer payouts via Paystack Transfers API

### Pipeline Integration
- "Send to Analysis" button on purchased datasets
- Server-side S3-to-S3 file copy (no client download needed)
- Redirects to ResearchForm Decode Review stage

### Seller features
- 4-step upload wizard with drag-and-drop
- Listing management (verify, relist, archive)
- Earnings analytics dashboard
- Wallet with transaction history
- Identity verification (student ID, researcher ID)

### Admin features
- Verification queue with PII details and scores
- Approve/reject with rejection reason sent to seller
- Seller verification management
- Platform revenue analytics
