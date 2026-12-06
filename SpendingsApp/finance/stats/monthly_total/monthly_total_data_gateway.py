
from abc import ABC, abstractmethod

from SpendingsApp.finance.user_data import UserData

class MonthlyTotalDataGateway(ABC):
    
    @abstractmethod
    def get_monthly_total(self, user: UserData, month: int, year: int) -> float:
        pass