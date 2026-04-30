"""
Seed collections and sample purchases/wishlist for all user types.
Run: python seed_collections.py  (from datanest/backend/ directory)
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from datanest.backend.database import SyncSessionLocal
from datanest.backend.models import (
    User, Dataset, DatasetCollection, CollectionDataset,
    Purchase, DatasetWishlist
)
import uuid, secrets
from decimal import Decimal
from datetime import datetime, timezone

db = SyncSessionLocal()
now = datetime.now(timezone.utc)

# ─── Get users ────────────────────────────────────────────────────────────────
admin      = db.query(User).filter(User.email == 'admin@datanest.app').first()
researcher = db.query(User).filter(User.email == 'researcher@datanest.app').first()
student    = db.query(User).filter(User.email == 'integ@test.com').first()

if not student:
    from datanest.backend.auth import hash_password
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
    print('Student user created: integ@test.com / integ1234')
else:
    print('Student user already exists:', student.email)

# ─── Get datasets ─────────────────────────────────────────────────────────────
datasets = db.query(Dataset).filter(Dataset.status == 'verified').all()
print(f'Found {len(datasets)} verified datasets')

if not datasets:
    print('ERROR: No verified datasets found. Run seed_data.py first.')
    db.close()
    sys.exit(1)

# ─── Seed collections ─────────────────────────────────────────────────────────
existing_cols = db.query(DatasetCollection).count()
if existing_cols == 0:
    collections_data = [
        {
            'name': 'Nigerian Research Bundle',
            'description': 'Comprehensive collection of datasets covering education, health, economics and society in Nigeria — ideal for multi-domain research projects.',
            'slug': 'nigerian-research-bundle',
            'domain': 'Nigeria',
            'datasets': [d for d in datasets if 'Nigeria' in (d.country or '')][:4],
        },
        {
            'name': 'West Africa Development Data',
            'description': 'Curated panel datasets from across West Africa covering agriculture, fintech, politics and demographics. Perfect for regional comparative studies.',
            'slug': 'west-africa-development-data',
            'domain': 'West Africa',
            'datasets': [d for d in datasets if 'West Africa' in (d.country or '') or 'Africa' in (d.title or '')][:4],
        },
        {
            'name': 'Health & Social Science Pack',
            'description': 'Mental health, wellbeing, unemployment and social behaviour datasets — all peer-reviewed and verified. Great for health policy and social science researchers.',
            'slug': 'health-social-science-pack',
            'domain': 'Health & Social Science',
            'datasets': [d for d in datasets if d.domain in ('Health & Medicine', 'Sociology', 'Psychology')][:4],
        },
        {
            'name': 'Free Open Datasets',
            'description': 'All free, openly licensed datasets available on DataNest. No payment required — download immediately after registration.',
            'slug': 'free-open-datasets',
            'domain': 'Open Access',
            'datasets': [d for d in datasets if float(d.price_naira or 0) == 0],
        },
    ]

    for col_data in collections_data:
        col_datasets = col_data.pop('datasets')
        if not col_datasets:
            continue
        col = DatasetCollection(
            id=str(uuid.uuid4()),
            name=col_data['name'],
            description=col_data['description'],
            slug=col_data['slug'],
            curator_id=admin.id if admin else (researcher.id if researcher else None),
            created_at=now,
        )
        db.add(col)
        db.flush()

        for i, ds in enumerate(col_datasets):
            link = CollectionDataset(
                collection_id=col.id,
                dataset_id=ds.id,
                position=i,
            )
            db.add(link)

        print(f'Collection created: "{col.name}" with {len(col_datasets)} datasets')

    db.commit()
    print(f'{len(collections_data)} collections seeded')
else:
    print(f'Collections already exist ({existing_cols}) — skipping')

# ─── Seed purchases for all user types ────────────────────────────────────────
free_datasets = [d for d in datasets if float(d.price_naira or 0) == 0]
paid_datasets = [d for d in datasets if float(d.price_naira or 0) > 0]

users_to_seed = [(u, label) for u, label in [(student, 'student'), (admin, 'admin'), (researcher, 'researcher')] if u]

for user, label in users_to_seed:
    existing_purchases = db.query(Purchase).filter(Purchase.buyer_id == user.id).count()
    if existing_purchases > 0:
        print(f'{label} already has {existing_purchases} purchases — skipping')
        continue

    # Give each user 1-2 free downloads and 1 paid purchase
    seeded = []
    targets = (free_datasets[:2] + paid_datasets[:1])
    for ds in targets:
        if ds.seller_id == user.id:
            continue  # can't buy your own dataset
        p = Purchase(
            id=str(uuid.uuid4()),
            buyer_id=user.id,
            dataset_id=ds.id,
            price_paid_naira=ds.price_naira or Decimal('0.00'),
            status='completed',
            download_token=secrets.token_urlsafe(20),
            downloaded_at=now,
            created_at=now,
        )
        db.add(p)
        seeded.append(ds.title[:40])

    # Add 2 wishlist items
    existing_wish = db.query(DatasetWishlist).filter(DatasetWishlist.user_id == user.id).count()
    if existing_wish == 0 and len(paid_datasets) >= 2:
        for ds in paid_datasets[1:3]:
            if ds.seller_id == user.id:
                continue
            w = DatasetWishlist(
                id=str(uuid.uuid4()),
                user_id=user.id,
                dataset_id=ds.id,
                created_at=now,
            )
            db.add(w)

    print(f'{label} seeded {len(seeded)} purchases:', seeded)

db.commit()
db.close()
print('\nDone! Library and collections are now populated.')
