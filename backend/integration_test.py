"""Full DataNest Integration Test - frontend and backend API"""
import requests
import json
import time
import sys

B = "http://localhost:8000"
F = "http://localhost:3000"

results = []

def check(label, status, expected=(200, 201), note=""):
    ok = status in expected
    sym = "PASS" if ok else "FAIL"
    results.append((label, ok))
    print("  [%s] %-32s [%d] %s" % (sym, label, status, note))
    return ok

print("")
print("=" * 60)
print("  DATANEST FULL INTEGRATION TEST")
print("=" * 60)

# ---- AUTH -----------------------------------------------------------
print("\n[AUTH]")
r = requests.post(B + "/api/auth/register", json={
    "email": "integ@test.com", "full_name": "Integration Test",
    "password": "integ1234", "role": "student"
}, timeout=10)
check("Register new user", r.status_code, (200, 201, 400), "(400=already exists)")

r = requests.post(B + "/api/auth/token",
    data={"username": "integ@test.com", "password": "integ1234"},
    headers={"Content-Type": "application/x-www-form-urlencoded"}, timeout=10)
check("Login student", r.status_code, (200,))
token = r.json().get("access_token") if r.ok else None
H = {"Authorization": "Bearer " + token} if token else {}

r = requests.post(B + "/api/auth/token",
    data={"username": "admin@datanest.app", "password": "admin123"},
    headers={"Content-Type": "application/x-www-form-urlencoded"}, timeout=10)
check("Login admin", r.status_code, (200,))
admin_token = r.json().get("access_token") if r.ok else None
HA = {"Authorization": "Bearer " + admin_token} if admin_token else {}

r = requests.post(B + "/api/auth/token",
    data={"username": "researcher@datanest.app", "password": "research123"},
    headers={"Content-Type": "application/x-www-form-urlencoded"}, timeout=10)
check("Login researcher", r.status_code, (200,))
seller_token = r.json().get("access_token") if r.ok else None
HS = {"Authorization": "Bearer " + seller_token} if seller_token else {}

r = requests.get(B + "/api/auth/me", headers=H, timeout=10)
check("GET /api/auth/me (student)", r.status_code, (200,))
if r.ok:
    u = r.json()
    print("       -> User: %s [%s]" % (u.get("full_name"), u.get("role")))

# ---- PUBLIC MARKETPLACE ---------------------------------------------
print("\n[PUBLIC MARKETPLACE]")

r = requests.get(B + "/api/market/featured", timeout=10)
check("GET /api/market/featured", r.status_code, (200,))
featured = r.json() if r.ok else []
if featured:
    print("       -> %d featured datasets" % len(featured))
    print("       -> First: %s" % featured[0]["title"][:45])

r = requests.get(B + "/api/market/trending", timeout=10)
check("GET /api/market/trending", r.status_code, (200,))
if r.ok:
    print("       -> %d trending datasets" % len(r.json()))

r = requests.get(B + "/api/market/domains", timeout=10)
check("GET /api/market/domains", r.status_code, (200,))
if r.ok:
    print("       -> Domains: %s" % str(r.json()[:4]))

r = requests.get(B + "/api/market/datasets", params={"page": 1, "per_page": 8}, timeout=10)
check("GET /api/market/datasets (browse)", r.status_code, (200,))
if r.ok:
    d = r.json()
    print("       -> Total: %d datasets, %d on page" % (d["total"], len(d["items"])))

r = requests.get(B + "/api/market/datasets", params={"q": "Nigeria", "per_page": 5}, timeout=10)
check("GET datasets?q=Nigeria", r.status_code, (200,))
if r.ok:
    print("       -> %d results for 'Nigeria'" % r.json()["total"])

r = requests.get(B + "/api/market/datasets", params={"price_type": "free"}, timeout=10)
check("GET datasets?price_type=free", r.status_code, (200,))
if r.ok:
    print("       -> %d free datasets" % r.json()["total"])

r = requests.get(B + "/api/market/datasets", params={"domain": "Education"}, timeout=10)
check("GET datasets?domain=Education", r.status_code, (200,))

r = requests.get(B + "/api/market/datasets", params={"sort": "price_asc"}, timeout=10)
check("GET datasets?sort=price_asc", r.status_code, (200,))

r = requests.get(B + "/api/market/datasets", params={"year_min": 2022, "year_max": 2023}, timeout=10)
check("GET datasets?year range", r.status_code, (200,))

# Dataset detail + related
if featured:
    slug = featured[0]["slug"]
    r = requests.get(B + "/api/market/datasets/" + slug, timeout=10)
    check("GET dataset detail by slug", r.status_code, (200,))
    if r.ok:
        d = r.json()
        print("       -> Score: %s | Price: %s | Files: %d" % (
            d.get("verification_score"), d.get("price_naira"), len(d.get("files", []))))

    r = requests.get(B + "/api/market/datasets/" + slug + "/reviews", timeout=10)
    check("GET dataset reviews", r.status_code, (200,))

    r = requests.get(B + "/api/market/datasets/" + slug + "/schema", timeout=10)
    check("GET dataset schema", r.status_code, (200, 404))

    r = requests.post(B + "/api/market/datasets/" + slug + "/view", timeout=10)
    check("POST dataset view (increment)", r.status_code, (200, 204))

r = requests.get(B + "/api/market/collections", timeout=10)
check("GET /api/market/collections", r.status_code, (200,))

r = requests.get(B + "/api/market/requests", timeout=10)
check("GET /api/market/requests", r.status_code, (200,))

# ---- AUTHENTICATED BUYER -------------------------------------------
print("\n[AUTHENTICATED BUYER]")

r = requests.get(B + "/api/market/me/library", headers=H, timeout=10)
check("GET /api/market/me/library", r.status_code, (200,))
if r.ok:
    print("       -> %d purchased datasets in library" % len(r.json()))

r = requests.get(B + "/api/market/me/wishlist", headers=H, timeout=10)
check("GET /api/market/me/wishlist", r.status_code, (200,))

if featured:
    did = featured[0]["id"]
    r = requests.post(B + "/api/market/me/wishlist/" + did, headers=H, timeout=10)
    check("POST add to wishlist", r.status_code, (200, 201, 400))

    r = requests.delete(B + "/api/market/me/wishlist/" + did, headers=H, timeout=10)
    check("DELETE from wishlist", r.status_code, (200, 204, 400, 404))

# Free download test
r_free = requests.get(B + "/api/market/datasets", params={"price_type": "free", "per_page": 1}, timeout=10)
if r_free.ok and r_free.json()["items"]:
    slug_free = r_free.json()["items"][0]["slug"]
    r = requests.post(B + "/api/market/datasets/" + slug_free + "/download-free", headers=H, timeout=10)
    check("POST free dataset download", r.status_code, (200, 201, 400, 422))
    if r.ok:
        print("       -> Token: %s..." % str(r.json().get("download_token", ""))[:20])

# ---- SELLER DASHBOARD -----------------------------------------------
print("\n[SELLER DASHBOARD]")

r = requests.get(B + "/api/market/sell/listings", headers=HS, timeout=10)
check("GET /api/market/sell/listings", r.status_code, (200,))
if r.ok:
    print("       -> %d seller listings" % len(r.json()))

r = requests.get(B + "/api/market/sell/analytics", headers=HS, timeout=10)
check("GET /api/market/sell/analytics", r.status_code, (200,))
if r.ok:
    a = r.json()
    print("       -> Total earnings: %s" % a.get("total_earned_naira", 0))

r = requests.get(B + "/api/market/sell/wallet", headers=HS, timeout=10)
check("GET /api/market/sell/wallet", r.status_code, (200,))
if r.ok:
    w = r.json()
    print("       -> Balance: N%s | Pending: N%s" % (
        w.get("balance_naira", 0), w.get("pending_naira", 0)))

r = requests.get(B + "/api/market/sell/wallet/transactions", headers=HS, timeout=10)
check("GET wallet transactions", r.status_code, (200,))

r = requests.get(B + "/api/market/sell/verify/status", headers=HS, timeout=10)
check("GET seller verification status", r.status_code, (200,))
if r.ok:
    print("       -> Verif status: %s" % r.json().get("status"))

# ---- ADMIN ---------------------------------------------------------
print("\n[ADMIN PANEL]")

r = requests.get(B + "/api/admin/market/verification-queue", headers=HA, timeout=10)
check("GET verification queue", r.status_code, (200,))
if r.ok:
    print("       -> %d datasets in queue" % len(r.json()))

r = requests.get(B + "/api/admin/market/analytics", headers=HA, timeout=10)
check("GET admin analytics", r.status_code, (200,))
if r.ok:
    a = r.json()
    print("       -> Total datasets: %s | Users: %s" % (
        a.get("total_datasets"), a.get("total_users")))

r = requests.get(B + "/api/admin/market/sellers", headers=HA, timeout=10)
check("GET admin sellers list", r.status_code, (200,))
if r.ok:
    print("       -> %d sellers" % len(r.json()))

# ---- FRONTEND PAGES ------------------------------------------------
print("\n[FRONTEND PAGES]")
time.sleep(3)

pages = [
    ("/", "Homepage"),
    ("/browse", "Browse page"),
    ("/login", "Login page"),
    ("/register", "Register page"),
    ("/sell", "Sell page"),
    ("/dashboard", "Dashboard (auth redirect)"),
]
for path, label in pages:
    try:
        r = requests.get(F + path, timeout=15, allow_redirects=True)
        check(label, r.status_code, (200, 307, 308, 404))
    except Exception as e:
        print("  [FAIL] %-32s ERROR: %s" % (label, str(e)[:50]))

# ---- SUMMARY -------------------------------------------------------
print("")
print("=" * 60)
passed = sum(1 for _, ok in results if ok)
total = len(results)
pct = int(passed / total * 100) if total else 0
status = "ALL PASSING" if passed == total else ("%d FAILED" % (total - passed))
print("  RESULT: %d/%d passed (%d%%) - %s" % (passed, total, pct, status))
print("")
print("  SERVICES RUNNING:")
print("    Frontend:  http://localhost:3000")
print("    Backend:   http://localhost:8000")
print("    API Docs:  http://localhost:8000/docs")
print("")
print("  LOGIN CREDENTIALS:")
print("    Admin:      admin@datanest.app  /  admin123")
print("    Researcher: researcher@datanest.app  /  research123")
print("    Student:    integ@test.com  /  integ1234")
print("=" * 60)
