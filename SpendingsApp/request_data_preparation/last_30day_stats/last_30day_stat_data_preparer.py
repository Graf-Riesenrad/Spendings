from dataclasses import dataclass
from datetime import date
from typing import Any, Dict

from SpendingsApp.finance.user_data import UserData
from SpendingsApp.request_data_preparation.user_converter import UserConverter


@dataclass
class Last30DayRequestData:
    user: UserData
    as_of_date: date


class Last30DayStatDataPreparer:

    def __init__(self, user_converter: UserConverter):
        self._user_converter = user_converter

    def prepare(self, data: Dict[str, Any]) -> Last30DayRequestData:
        user = self._extract_user(data)
        as_of_date = self._extract_as_of_date(data)
        return Last30DayRequestData(user=user, as_of_date=as_of_date)

    def _extract_user(self, data: Dict[str, Any]) -> UserData:
        user_request = data.get("user")
        if user_request is None:
            raise ValueError("Missing required field: user")

        return self._user_converter.convert_to_user(user_request)

    def _extract_as_of_date(self, data: Dict[str, Any]) -> date:
        as_of_date = data.get("as_of_date")
        if as_of_date is None:
            raise ValueError("Missing required field: as_of_date")

        try:
            return date.fromisoformat(as_of_date)
        except (TypeError, ValueError):
            raise ValueError("Invalid as_of_date format: expected an ISO date.") from None