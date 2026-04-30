"""
Async diagnostic — directly runs the featured endpoint logic to find the 500 error.
Run: python debug_api.py  (from backend/ directory)
"""
import sys, asyncio
sys.path.insert(0, r'C:\Users\HP\Downloads\datanest_full_codebase')

async def main():
    from datanest.backend.database import AsyncSessionLocal
    from datanest.backend.models import Dataset
    from datanest.backend.schemas import DatasetListItem
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload

    async with AsyncSessionLocal() as db:
        print("DB session opened OK")
        try:
            result = await db.execute(
                select(Dataset)
                .options(selectinload(Dataset.seller), selectinload(Dataset.files))
                .where(Dataset.status == "verified", Dataset.visibility == "public", Dataset.featured == True)
                .limit(8)
            )
            datasets = result.scalars().all()
            print(f"Found {len(datasets)} featured datasets")
            for d in datasets:
                try:
                    item = DatasetListItem.model_validate(d)
                    print(f"  OK: {d.title[:50]}")
                except Exception as e:
                    print(f"  SCHEMA ERROR on '{d.title[:40]}': {e}")
        except Exception as e:
            import traceback
            print(f"QUERY ERROR: {e}")
            traceback.print_exc()

asyncio.run(main())
