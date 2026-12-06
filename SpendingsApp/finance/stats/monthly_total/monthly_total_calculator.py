
import datetime
from dataclasses import dataclass

from SpendingsApp.finance.user_data import UserData

from .monthly_total_data_gateway import MonthlyTotalDataGateway

@dataclass
class MonthlyTotal:
    month: int
    year: int
    total: float

    def __repr__(self):
        return f"{self.year}-{self.month}, total={self.total}"


MAX_MONTH_COUNT = 24

class MonthlyTotalCalculator:
    def __init__(self, database_gateway: MonthlyTotalDataGateway):
        self.database_gateway = database_gateway

    def calculate(self, user: UserData, last_month: datetime.date, month_count: int) -> list[MonthlyTotal]:
        """Return monthly totals oldest first, including last_month.

        Raise ValueError if month_count is outside the range 1 to 24.
        """
        if not 1 <= month_count <= MAX_MONTH_COUNT:
            raise ValueError(f"month_count must be between 1 and {MAX_MONTH_COUNT}.")

        months = self.get_months(last_month, month_count)

        totals = []
        for month in months:
           total = self.database_gateway.get_monthly_total(user, month.month, month.year)
           totals.append(MonthlyTotal(month=month.month, year=month.year, total=total))

        return totals

    def get_months(self, last_month: datetime.date, month_count: int) -> list[datetime.date]:
        year = last_month.year
        month = last_month.month
        months = []
        for _ in range(month_count):
            actual_month = datetime.date(year, month, 1)
            months.append(actual_month)
            month -= 1
            if month == 0:
                month = 12
                year -= 1

            if year < 1:
                raise ValueError("The requested range starts before year 1.")

        return list(reversed(months))
