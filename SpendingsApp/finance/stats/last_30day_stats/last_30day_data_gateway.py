
from abc import ABC, abstractmethod
import datetime

from SpendingsApp.finance.category_data import CategoryData
from SpendingsApp.finance.stats.last_30day_stats.last_30days_statistics import CategoryStats
from SpendingsApp.finance.user_data import UserData

class Last30DayDataGateway(ABC):

    @abstractmethod
    def get_total_spending(self, start_date: datetime.date, end_date: datetime.date, user: UserData) -> float:
        pass

    @abstractmethod
    def get_top_category(self, start_date: datetime.date, end_date: datetime.date, user: UserData) -> CategoryStats:
        pass
    