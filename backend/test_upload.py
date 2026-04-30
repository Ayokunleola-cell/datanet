"""Test the dataset upload endpoint end-to-end"""
import requests
import io

# Login as researcher
r = requests.post("http://localhost:8000/api/auth/token",
    data={"username": "researcher@datanest.app", "password": "research123"},
    headers={"Content-Type": "application/x-www-form-urlencoded"})
token = r.json()["access_token"]
H = {"Authorization": "Bearer " + token}
print("Logged in as researcher:", r.status_code)

# Create a test CSV
csv_content = b"name,age,grade,score\nAlice,22,400L,85\nBob,23,300L,78\nChidi,21,500L,92\n"

# Upload — mimicking exactly what axios does (no explicit Content-Type)
resp = requests.post(
    "http://localhost:8000/api/market/sell/datasets",
    headers=H,
    files={"file": ("test_dataset.csv", io.BytesIO(csv_content), "text/csv")},
    data={
        "title": "Test Upload Dataset API Check",
        "description": "This is a test dataset created to verify upload works. It contains student grade data from a Nigerian university.",
        "domain": "Education",
        "country": "Nigeria",
        "collection_method": "Survey",
        "year_collected": "2024",
        "license": "CC-BY",
        "price_naira": "1500",
        "tags": '["test", "education"]',
        "visibility": "public",
    }
)
print("Upload status:", resp.status_code)
if resp.ok:
    d = resp.json()
    print("SUCCESS! Dataset created:")
    print("  ID:    ", d.get("id", d.get("dataset_id", "?")))
    print("  Title: ", d.get("title", "?"))
    print("  Slug:  ", d.get("slug", "?"))
    print("  Status:", d.get("status", "?"))
    print("  Score: ", d.get("verification_score", "?"))
else:
    import json
    try:
        err = resp.json()
        print("ERROR:", json.dumps(err, indent=2)[:800])
    except Exception:
        print("ERROR:", resp.text[:800])
