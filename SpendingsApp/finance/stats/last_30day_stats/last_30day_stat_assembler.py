
import datetime
from .last_30days_statistics import Last30DayStatistics
from .last_30day_data_gateway import Last30DayDataGateway
from .no_spendings_error import NoSpendingsError
from ...user_data import UserData

class Last30DayStatAssembler:

    def __init__(self, data_gateway: Last30DayDataGateway):
        self._data_gateway = data_gateway

    def assemble(self, as_of_date: datetime.date, user: UserData) -> Last30DayStatistics:
        start_date = as_of_date - datetime.timedelta(days=29)
        total = self._data_gateway.get_total_spending(start_date, as_of_date, user)
        try:
            top_category = self._data_gateway.get_top_category(start_date, as_of_date, user)
        except NoSpendingsError:
            top_category = None

        return Last30DayStatistics(
            spending_total=total,
            dayly_average=total / 30,
            top_category=top_category,
        )