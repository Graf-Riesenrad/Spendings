
import datetime

from dataclasses import dataclass

from SpendingsApp.finance.user_data import UserData
from SpendingsApp.request_data_preparation.user_converter import UserConverter

@dataclass
class MonthlyTotalRequestData:
    month: int
    year: int
    month_count: int
    user: UserData

USER_FIELD = "user"
MONTH_FIELD = "month"
YEAR_FIELD = "year"
MONTH_COUNT_FIELD = "month_count"


class MonthlyTotalDataPreparer:
    def __init__(self, user_converter: UserConverter):
        self.user_converter = user_converter
        self.required_fields = [MONTH_FIELD, YEAR_FIELD, MONTH_COUNT_FIELD, USER_FIELD]


    def prepare(self, input_data: dict[str, any]) -> MonthlyTotalRequestData:
        self.check_required_fields(input_data)
        date = self.convert_year_and_month(input_data)
        month_count = self.convert_month_count(input_data)
        user = self.user_converter.convert_to_user(input_data[USER_FIELD])
        return MonthlyTotalRequestData(
            month=date.month,
            year=date.year,
            month_count=month_count,
            user=user
        )

    def check_required_fields(self, input_data: dict[str, any]):
        for field in self.required_fields:
            if field not in input_data or input_data[field] is None:
                raise ValueError(f"Missing required field: {field}")

        return True

    def convert_month_count(self, input_data: dict[str, any]) -> int:
        try:
            month_count = int(input_data[MONTH_COUNT_FIELD])
        except ValueError as e:
            message = f"Invalid month count ({input_data[MONTH_COUNT_FIELD]})"
            raise ValueError(f"{message}") from e

        if month_count <= 0:
            raise ValueError(f"Month count must be positive but was {month_count}")
        
        return month_count

    def convert_year_and_month(self, input_data: dict[str, any]) -> datetime.date:
        import datetime
        try:
            month = int(input_data[MONTH_FIELD])
            year = int(input_data[YEAR_FIELD])
        except ValueError as e:
            message = f"Invalid month or year ({input_data[YEAR_FIELD]}-{input_data[MONTH_FIELD]})"
            raise ValueError(f"{message}") from e

        if month < 1 or month > 12:
            raise ValueError(f"Month must be between 1 and 12 but was {month}")
        if year < 1:
            raise ValueError(f"Year must be positive but was {year}")
        return datetime.date(year, month, 1)

    