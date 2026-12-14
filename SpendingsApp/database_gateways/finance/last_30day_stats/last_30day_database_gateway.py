
import datetime

from django.db.models import Sum

from SpendingsApp.finance.category_data import CategoryData
from SpendingsApp.finance.stats.last_30day_stats.last_30day_data_gateway import Last30DayDataGateway
from SpendingsApp.finance.stats.last_30day_stats.last_30days_statistics import CategoryStats
from SpendingsApp.finance.stats.last_30day_stats.no_spendings_error import NoSpendingsError
from SpendingsApp.finance.user_data import UserData
from SpendingsApp.models import Spending


class Last30DayDatabaseGateway(Last30DayDataGateway):

    def get_total_spending(self, start_date: datetime.date, end_date: datetime.date, user: UserData) -> float:
        total = Spending.objects.filter(
            user_id=user.id,
            spendingDate__range=(start_date, end_date),
        ).aggregate(total=Sum("amount"))["total"]
        
        return_val = 0.0
        if total is not None:
            return_val = total
        
        return return_val

    def get_top_category(self, start_date: datetime.date, end_date: datetime.date, user: UserData) -> CategoryStats:
        top = (
            Spending.objects.filter(
                user_id=user.id,
                spendingDate__range=(start_date, end_date),
            )
            .values("category_id", "category__name")
            .annotate(total=Sum("amount"))
            .order_by("-total", "category_id")
            .first()
        )
        if top is None:
            raise NoSpendingsError("No spending found in the requested date range.")

        return CategoryStats(
            top_category=CategoryData(id=top["category_id"], name=top["category__name"]),
            spent_by_this_category=top["total"],
        )
