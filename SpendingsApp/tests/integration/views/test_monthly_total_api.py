from datetime import date

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.urls import reverse

from SpendingsApp.models import Category, Spending


@override_settings(ALLOWED_HOSTS=["testserver", "localhost", "127.0.0.1"])
class MonthlyTotalApiTest(TestCase):
    def setUp(self):
        users = get_user_model()
        self.user = users.objects.create_user(username="alice")
        other_user = users.objects.create_user(username="bob")
        category = Category.objects.create(name="Groceries", user=self.user)
        other_category = Category.objects.create(name="Other", user=other_user)
        Spending.objects.create(
            user=self.user, category=category, spendingDate=date(2025, 12, 31),
            description="December", amount=10.5,
        )
        Spending.objects.create(
            user=self.user, category=category, spendingDate=date(2026, 1, 1),
            description="January", amount=20.0,
        )
        Spending.objects.create(
            user=other_user, category=other_category, spendingDate=date(2026, 1, 1),
            description="Other user", amount=999.0,
        )
        self.url = reverse("monthly_totals")

    def test_requires_authentication(self):
        response = self.client.get(self.url)

        self.assertRedirects(response, f"{reverse('login')}?next={self.url}")

    def test_returns_authenticated_users_totals_oldest_first(self):
        self.client.force_login(self.user)
        response = self.client.get(
            self.url, {"year": 2026, "month": 1, "month_count": 3, "user": "bob"}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            "monthly_totals": [
                {"year": 2025, "month": 11, "total": 0.0},
                {"year": 2025, "month": 12, "total": 10.5},
                {"year": 2026, "month": 1, "total": 20.0},
            ]
        })

    def test_rejects_invalid_requests(self):
        self.client.force_login(self.user)
        for params in [
            {"year": 2026, "month": 1},
            {"year": 2026, "month": 13, "month_count": 1},
            {"year": 2026, "month": 1, "month_count": 25},
            {"year": 1, "month": 1, "month_count": 2},
        ]:
            with self.subTest(params=params):
                response = self.client.get(self.url, params)
                self.assertEqual(response.status_code, 400)

    def test_accepts_january_of_year_one(self):
        self.client.force_login(self.user)
        response = self.client.get(self.url, {"year": 1, "month": 1, "month_count": 1})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            "monthly_totals": [{"year": 1, "month": 1, "total": 0.0}]
        })
