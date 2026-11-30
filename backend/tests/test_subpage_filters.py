from test_payroll_finance import voucher, assessment


def test_finance_filters_preserve_employee_visibility_and_counts(fixture):
    f = fixture
    row = voucher(f, reference="SEARCH-ONE")
    voucher(f, reference="OTHER-TWO")
    assessment(f, reference="SEARCH-KPI")
    owner = f["clients"]["manager"]
    alice = f["clients"]["alice"]
    for endpoint, reference in [("vouchers", "SEARCH-ONE"), ("kpi", "SEARCH-KPI")]:
        path = f"/api/v1/payroll/{endpoint}?month=2025-01&q=SEARCH&status=draft"
        response = owner.get(path)
        assert response.status_code == 200, response.text
        assert response.json()["total"] == 1
        assert response.json()["items"][0]["reference"] == reference
        assert alice.get(path).json() == {"items": [], "total": 0}
        assert owner.get(path.replace("q=SEARCH", "q=Alice")).json()["total"] >= 1
        assert owner.get(path.replace("status=draft", "status=approved")).json()["total"] == 0
    assert row["status"] == "draft"
