from unittest.mock import Mock

import pytest

from SpendingsApp.finance.user_data import UserData
from SpendingsApp.request_data_preparation.monthly_total.monthly_total_data_preparer import (
    MonthlyTotalDataPreparer,
    MonthlyTotalRequestData,
)
from SpendingsApp.request_data_preparation.user_converter import UserConverter


@pytest.fixture
def user_converter() -> Mock:
    converter = Mock(spec=UserConverter)
    converter.convert_to_user.return_value = UserData(id=7, name="alice")
    return converter


@pytest.fixture
def preparer(user_converter: Mock) -> MonthlyTotalDataPreparer:
    return MonthlyTotalDataPreparer(user_converter)


@pytest.fixture
def request_data() -> dict[str, object]:
    return {"month": "1", "year": "2026", "month_count": "12", "user": "alice"}


@pytest.mark.parametrize(
    "month, year, month_count, expected_result",
    [
        ("1", "2026", "12", (1, 2026, 12)),
        (12, 9999, 1, (12, 9999, 1)),
        ("2", "1", "25", (2, 1, 25)),
        (6, 2024, 1000, (6, 2024, 1000)),
    ],
)
@pytest.mark.parametrize(
    "request_user, expected_user",
    [
        ("alice", UserData(id=7, name="alice")),
        (42, UserData(id=42, name="bob")),
        ({"id": 3}, UserData(id=3, name="carol")),
    ],
)
def test_prepare_converts_fields_and_user(
    preparer: MonthlyTotalDataPreparer,
    user_converter: Mock,
    request_data: dict[str, object],
    month: object,
    year: object,
    month_count: object,
    expected_result: tuple[int, int, int],
    request_user: object,
    expected_user: UserData,
):
    request_data.update(month=month, year=year, month_count=month_count, user=request_user)
    user_converter.convert_to_user.return_value = expected_user

    result = preparer.prepare(request_data)

    assert isinstance(result, MonthlyTotalRequestData)
    assert (result.month, result.year, result.month_count) == expected_result
    assert result.user == expected_user
    user_converter.convert_to_user.assert_called_once_with(request_user)


@pytest.mark.parametrize("field", ["month", "year", "month_count", "user"])
@pytest.mark.parametrize("missing", [True, False], ids=["absent", "none"])
def test_prepare_rejects_missing_fields(
    preparer: MonthlyTotalDataPreparer,
    request_data: dict[str, object],
    field: str,
    missing: bool,
):
    if missing:
        del request_data[field]
    else:
        request_data[field] = None

    with pytest.raises(ValueError):
        preparer.prepare(request_data)


@pytest.mark.parametrize(
    "field, value",
    [
        ("month", 0), ("month", 13), ("month", "invalid"), ("month", "1.5"),
        ("year", 0), ("year", 10000), ("year", "invalid"), ("year", "2024.5"),
        ("month_count", 0), ("month_count", -1), ("month_count", "invalid"),
        ("month_count", "1.5"),
    ],
)
def test_prepare_rejects_invalid_numeric_fields(
    preparer: MonthlyTotalDataPreparer,
    request_data: dict[str, object],
    field: str,
    value: object,
):
    request_data[field] = value

    with pytest.raises(ValueError):
        preparer.prepare(request_data)


def test_prepare_propagates_user_conversion_error(
    preparer: MonthlyTotalDataPreparer,
    user_converter: Mock,
    request_data: dict[str, object],
):
    user_converter.convert_to_user.side_effect = ValueError("Invalid user")

    with pytest.raises(ValueError, match="Invalid user"):
        preparer.prepare(request_data)
