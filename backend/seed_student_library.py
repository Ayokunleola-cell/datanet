"""
Seed sample purchases and wishlist for the student user so their Library page shows data.
Run: python seed_student_library.py  (from datanest/backend/)
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from datanest.backend.database import SyncSessionLocal
from datanest.backend.models import User, Dataset, Purchase, DatasetWishlist
from datanest.backend.auth import hash_password
from decimal import Decimal
import uuid, secrets
from datetime import datetime, timezone

db = SyncSessionLocal()
now = datetime.now(timezone.utc)

# ── Get or create student ──────────────────────────────────────────────────────
student = db.query(User).filter(User.email == 'integ@test.com').first()
if not student:
    student = User(
        id=str(uuid.uuid4()),
        email='integ@test.com',
        full_name='Integration Test',
        hashed_password=hash_password('integ1234'),
        role='student',
        username='integ_test',
        institution='Test University',
    )
    db.add(student)
    db.flush()
    print('Created student user')
else:
    print('Student exists:', student.email)

# ── Get verified datasets ──────────────────────────────────────────────────────
datasets = db.query(Dataset).filter(
    Dataset.status == 'verified',
    Dataset.seller_id != student.id,   # can't buy your own
).all()
print(f'Found {len(datasets)} available datasets')

if not datasets:
    print('No datasets — run seed_data.py first')
    db.close(); sys.exit(1)

# ── Clear existing purchases for clean slate ───────────────────────────────────
free_ds = [d for d in datasets if float(d.price_naira or 0) == 0]
paid_ds = [d for d in datasets if float(d.price_naira or 0) > 0]

existing = db.query(Purchase).filter(Purchase.buyer_id == student.id).count()
print(f'Student already has {existing} purchases')

if existing == 0:
    # Give student: 2 free downloads + 1 paid purchase
    to_buy = free_ds[:2] + paid_ds[:1]

    for ds in to_buy:
        p = Purchase(
            id=str(uuid.uuid4()),
            buyer_id=student.id,
            dataset_id=ds.id,
            price_paid_naira=ds.price_naira or Decimal('0.00'),
            status='completed',
            download_token=secrets.token_urlsafe(20),
            downloaded_at=now,
            created_at=now,
        )
        db.add(p)
        print(f'  Purchase: "{ds.title[:50]}" — N{ds.price_naira}')

# ── Wishlist ───────────────────────────────────────────────────────────────────
existing_wish = db.query(DatasetWishlist).filter(DatasetWishlist.user_id == student.id).count()
if existing_wish == 0:
    wish_targets = [d for d in paid_ds if d.seller_id != student.id][:3]
    for ds in wish_targets:
        db.add(DatasetWishlist(
            id=str(uuid.uuid4()),
            user_id=student.id,
            dataset_id=ds.id,
            created_at=now,
        ))
        print(f'  Wishlist: "{ds.title[:50]}"')

db.commit()
db.close()
print('\nDone — student library is now populated.')
