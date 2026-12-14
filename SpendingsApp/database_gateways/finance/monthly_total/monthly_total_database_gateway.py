
from calendar import monthrange
from datetime import date

from django.db.models import Sum

from SpendingsApp.finance.stats.monthly_total.monthly_total_data_gateway import MonthlyTotalDataGateway
from SpendingsApp.finance.user_data import UserData
from SpendingsApp.models import Spending


class MonthlyTotalDatabaseGateway(MonthlyTotalDataGateway):

    def get_monthly_total(self, user: UserData, month: int, year: int) -> float:
        start = date(year, month, 1)
        last_month_day = monthrange(year, month)[1]
        end = date(year, month, last_month_day)
        total = Spending.objects.filter(
            user_id=user.id,
            spendingDate__range=(start, end),
        ).aggregate(total=Sum("amount"))["total"]

        if total is None:
            total = 0.0
        else:
            total = float(total)

        return total 