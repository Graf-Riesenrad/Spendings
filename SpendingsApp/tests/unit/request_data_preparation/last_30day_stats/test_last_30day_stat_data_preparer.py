from datetime import date
from typing import Dict
from unittest.mock import Mock

import pytest

from SpendingsApp.finance.user_data import UserData
from SpendingsApp.request_data_preparation.last_30day_stats.last_30day_stat_data_preparer import (
    Last30DayRequestData,
    Last30DayStatDataPreparer,
)
from SpendingsApp.request_data_preparation.user_converter import UserConverter


@pytest.fixture
def user_converter_mock() -> Mock:
    mock = Mock(spec=UserConverter)
    mock.convert_to_user.return_value = UserData(id=1, name="Test User")
    return mock


@pytest.fixture
def data_preparer(user_converter_mock: Mock) -> Last30DayStatDataPreparer:
    return Last30DayStatDataPreparer(user_converter_mock)


def get_example_request_data(
        user: object = "user", as_of_date: object = "2026-12-03") -> Dict[str, object]:
    return {"user": user, "as_of_date": as_of_date}


@pytest.mark.parametrize(("request_user", "expected_user"), [
    ("user", UserData(id=1, name="Test User")),
    ({"id": 2, "name": "Another User"}, UserData(id=2, name="Another User")),
    (42, UserData(id=3, name="Third User")),
])
@pytest.mark.parametrize(("as_of_date", "expected_date"), [
    ("2026-12-03", date(2026, 12, 3)),
    ("2024-02-29", date(2024, 2, 29)),
    ("2000-01-01", date(2000, 1, 1)),
])
def test_prepare_shouldReturnRequestDataWithConvertedUserAndParsedDate(
        data_preparer: Last30DayStatDataPreparer,
        user_converter_mock: Mock,
        request_user: object,
        expected_user: UserData,
        as_of_date: str,
        expected_date: date) -> None:
    user_converter_mock.convert_to_user.return_value = expected_user

    request_data = get_example_request_data(user=request_user, as_of_date=as_of_date)
    prepared_data = data_preparer.prepare(request_data)

    user_converter_mock.convert_to_user.assert_called_once_with(request_user)
    assert isinstance(prepared_data, Last30DayRequestData)
    assert expected_user == prepared_data.user
    assert expected_date == prepared_data.as_of_date


def test_prepare_shouldRaiseExceptionIfUserIsMissing(
        data_preparer: Last30DayStatDataPreparer,
        user_converter_mock: Mock) -> None:
    request_data = {"as_of_date": "2026-12-03"}

    with pytest.raises(ValueError, match="Missing required field: user"):
        data_preparer.prepare(request_data)

    user_converter_mock.convert_to_user.assert_not_called()


def test_prepare_shouldPropagateUserConversionError(
        data_preparer: Last30DayStatDataPreparer,
        user_converter_mock: Mock) -> None:
    user_converter_mock.convert_to_user.side_effect = ValueError("Invalid user")

    with pytest.raises(ValueError, match="Invalid user"):
        data_preparer.prepare(get_example_request_data())


def test_prepare_shouldRaiseExceptionIfAsOfDateIsMissing(
        data_preparer: Last30DayStatDataPreparer) -> None:
    with pytest.raises(ValueError, match="Missing required field: as_of_date"):
        data_preparer.prepare({"user": "user"})


@pytest.mark.parametrize("as_of_date", [
    "not-a-date",
    "12/03/2026",
    "2026-13-03",
    "2026-02-30",
])
def test_prepare_shouldRaiseExceptionIfAsOfDateIsNotValidIsoDate(
        data_preparer: Last30DayStatDataPreparer,
        as_of_date: str) -> None:
    with pytest.raises(ValueError):
        data_preparer.prepare(get_example_request_data(as_of_date=as_of_date))
