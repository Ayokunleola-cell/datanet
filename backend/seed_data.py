"""
Seed script — creates admin user and sample datasets for local dev.
Run: python seed_data.py  (from datanest/backend/ directory)
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from datanest.backend.database import SyncSessionLocal
from datanest.backend.models import User, Dataset, DatasetFile
from datanest.backend.auth import hash_password
from decimal import Decimal
import uuid, re
from datetime import datetime, timezone

def slugify(text):
    slug = re.sub(r'[^a-z0-9]+', '-', text.lower().strip())
    return slug.strip('-')[:80] + '-' + uuid.uuid4().hex[:6]

db = SyncSessionLocal()

# Admin user
admin = db.query(User).filter(User.email == 'admin@datanest.app').first()
if not admin:
    admin = User(
        id=str(uuid.uuid4()),
        email='admin@datanest.app',
        full_name='DataNest Admin',
        hashed_password=hash_password('admin123'),
        role='admin',
        username='admin',
        institution='DataNest'
    )
    db.add(admin)
    db.flush()
    print('Admin user created: admin@datanest.app / admin123')
else:
    print('Admin user already exists')

# Researcher user
researcher = db.query(User).filter(User.email == 'researcher@datanest.app').first()
if not researcher:
    researcher = User(
        id=str(uuid.uuid4()),
        email='researcher@datanest.app',
        full_name='Dr. Amara Okafor',
        hashed_password=hash_password('research123'),
        role='researcher',
        username='amara_okafor',
        institution='University of Lagos'
    )
    db.add(researcher)
    db.flush()
    print('Researcher user created: researcher@datanest.app / research123')
else:
    print('Researcher user already exists')

# Seed datasets
existing = db.query(Dataset).count()
if existing == 0:
    samples = [
        dict(
            title='Nigerian Student Academic Performance Survey 2023',
            description='Comprehensive survey data on academic performance, study habits, and socioeconomic factors affecting 1,200 undergraduate students across 5 Nigerian universities. Includes GPA, study hours, parental income, and access to educational resources. Collected via structured questionnaire.',
            domain='Education', country='Nigeria', collection_method='survey',
            year_collected=2023, sample_size=1200, price_naira=Decimal('2500.00'),
            license='CC-BY', tags=['education', 'students', 'Nigeria', 'academic performance'],
            featured=True, download_count=432, view_count=1876,
            average_rating=Decimal('4.50'), verification_score=85,
        ),
        dict(
            title='West Africa Agricultural Yield Dataset 2020-2022',
            description='Panel dataset on crop yields, rainfall patterns, fertilizer use, and market prices across 8 West African countries. Covers maize, cassava, yam, and rice production with 850 farm households surveyed over 3 years. Rich longitudinal data for food security research.',
            domain='Agriculture', country='West Africa', collection_method='observation',
            year_collected=2022, sample_size=850, price_naira=Decimal('8500.00'),
            license='CC-BY-NC', tags=['agriculture', 'crop yield', 'West Africa', 'food security'],
            featured=True, download_count=218, view_count=945,
            average_rating=Decimal('4.80'), verification_score=92,
        ),
        dict(
            title='Lagos Mental Health and Well-being Survey 2023',
            description='Survey on mental health indicators, stress levels, and access to psychological support among 600 adults in Lagos. Includes PHQ-9 depression screening, GAD-7 anxiety scores, and demographic variables. Vital resource for health policy and mental health research.',
            domain='Health & Medicine', country='Nigeria', collection_method='survey',
            year_collected=2023, sample_size=600, price_naira=Decimal('5000.00'),
            license='CC-BY-NC', tags=['mental health', 'Lagos', 'wellbeing', 'psychology'],
            featured=False, download_count=167, view_count=720,
            average_rating=Decimal('4.20'), verification_score=78,
        ),
        dict(
            title='African Fintech Adoption and Financial Inclusion Study',
            description='Research dataset on mobile money adoption, fintech usage patterns, and financial inclusion across urban and rural populations in Nigeria, Ghana, and Kenya. 2,100 respondents covering demographics, transaction frequency, and barriers to adoption.',
            domain='Economics & Finance', country='Nigeria', collection_method='survey',
            year_collected=2022, sample_size=2100, price_naira=Decimal('12000.00'),
            license='CC-BY', tags=['fintech', 'financial inclusion', 'mobile money', 'Africa'],
            featured=True, download_count=389, view_count=1543,
            average_rating=Decimal('4.70'), verification_score=88,
        ),
        dict(
            title='Nigerian Youth Unemployment and Skills Gap Survey 2023',
            description='Survey examining youth unemployment rates, skills mismatch, vocational training uptake, and entrepreneurial intentions among 18-35 year olds across 6 geopolitical zones of Nigeria. Free and open for academic research use.',
            domain='Sociology', country='Nigeria', collection_method='survey',
            year_collected=2023, sample_size=1800, price_naira=Decimal('0.00'),
            license='CC0', tags=['youth', 'unemployment', 'Nigeria', 'skills', 'labour market'],
            featured=False, download_count=892, view_count=3210,
            average_rating=Decimal('4.30'), verification_score=90,
        ),
        dict(
            title='Sub-Saharan Africa Climate Change Perception Survey',
            description='Population survey on awareness of climate change, behavioral adaptations, policy preferences, and environmental impact observations in 12 sub-Saharan African countries. 3,400 respondents, multilingual data collection across rural and urban areas.',
            domain='Environment', country='Nigeria', collection_method='survey',
            year_collected=2021, sample_size=3400, price_naira=Decimal('3500.00'),
            license='CC-BY', tags=['climate change', 'Africa', 'environment', 'perception'],
            featured=False, download_count=145, view_count=678,
            average_rating=Decimal('4.10'), verification_score=82,
        ),
        dict(
            title='Nigerian E-Commerce Consumer Behavior Dataset 2023',
            description='Comprehensive dataset tracking online shopping behavior, payment preferences, and platform trust among 950 Nigerian consumers. Includes data on Jumia, Konga, and social commerce transactions, cart abandonment rates, and delivery satisfaction.',
            domain='Business', country='Nigeria', collection_method='survey',
            year_collected=2023, sample_size=950, price_naira=Decimal('4500.00'),
            license='CC-BY', tags=['e-commerce', 'Nigeria', 'consumer behavior', 'business'],
            featured=False, download_count=203, view_count=856,
            average_rating=Decimal('4.40'), verification_score=86,
        ),
        dict(
            title='West Africa Political Participation and Democracy Survey',
            description='Survey data on voter participation, trust in political institutions, and democratic attitudes across Nigeria, Ghana, Senegal, and Cote dIvoire. 4,200 adult respondents surveyed in 2022 election cycles. Ideal for political science and governance research.',
            domain='Political Science', country='West Africa', collection_method='survey',
            year_collected=2022, sample_size=4200, price_naira=Decimal('6500.00'),
            license='CC-BY-NC', tags=['democracy', 'elections', 'West Africa', 'political science'],
            featured=False, download_count=128, view_count=512,
            average_rating=Decimal('4.60'), verification_score=84,
        ),
    ]

    now = datetime.now(timezone.utc)
    for s in samples:
        did = str(uuid.uuid4())
        tags = s.pop('tags', [])
        featured = s.pop('featured', False)
        download_count = s.pop('download_count', 0)
        view_count = s.pop('view_count', 0)
        average_rating = s.pop('average_rating', None)
        verification_score = s.pop('verification_score', 0)

        d = Dataset(
            id=did,
            seller_id=researcher.id,
            slug=slugify(s['title']),
            tags=tags,
            status='verified',
            visibility='public',
            price_usd=Decimal('0.00'),
            featured=featured,
            download_count=download_count,
            view_count=view_count,
            purchase_count=int(download_count * 0.3),
            average_rating=average_rating,
            verification_score=verification_score,
            verified_at=now,
            published_at=now,
            has_pii_flag=False,
            **s
        )
        db.add(d)

        df = DatasetFile(
            id=str(uuid.uuid4()),
            dataset_id=did,
            format='csv',
            file_path=f'datasets/{researcher.id}/{did}/data.csv',
            file_size_bytes=150000 + (s.get('sample_size', 100) * 200),
            row_count=s.get('sample_size'),
            column_count=15,
            is_primary=True,
        )
        db.add(df)

    print(f'{len(samples)} sample datasets seeded successfully')
else:
    print(f'Database already has {existing} datasets — skipping seed')

db.commit()
db.close()
print('\nDone! Login credentials:')
print('  Admin:      admin@datanest.app / admin123')
print('  Researcher: researcher@datanest.app / research123')
