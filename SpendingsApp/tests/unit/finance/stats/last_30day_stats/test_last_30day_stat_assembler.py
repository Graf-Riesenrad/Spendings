from datetime import date
from unittest.mock import Mock

import pytest

from SpendingsApp.finance.category_data import CategoryData
from SpendingsApp.finance.stats.last_30day_stats.last_30day_data_gateway import Last30DayDataGateway
from SpendingsApp.finance.stats.last_30day_stats.last_30day_stat_assembler import Last30DayStatAssembler
from SpendingsApp.finance.stats.last_30day_stats.last_30days_statistics import CategoryStats
from SpendingsApp.finance.stats.last_30day_stats.no_spendings_error import NoSpendingsError
from SpendingsApp.finance.user_data import UserData


@pytest.fixture
def data_gateway() -> Mock:
    gateway = Mock(spec=Last30DayDataGateway)
    gateway.get_total_spending.return_value = 120.0
    gateway.get_top_category.return_value = CategoryStats(
        CategoryData(id=1, name="Groceries"), 75.0
    )
    return gateway


@pytest.fixture
def assembler(data_gateway: Mock) -> Last30DayStatAssembler:
    return Last30DayStatAssembler(data_gateway)


@pytest.mark.parametrize(
    "as_of_date, start_date",
    [
        (date(2026, 1, 30), date(2026, 1, 1)),
        (date(2026, 1, 10), date(2025, 12, 12)),
        (date(2024, 3, 1), date(2024, 2, 1)),
    ],
)
@pytest.mark.parametrize(
    "user",
    [UserData(id=1, name="alice"), UserData(id=2, name="bob")],
)
def test_assemble_requests_inclusive_30_day_window_for_user(
    assembler: Last30DayStatAssembler,
    data_gateway: Mock,
    as_of_date: date,
    start_date: date,
    user: UserData,
):
    assembler.assemble(as_of_date, user)

    data_gateway.get_total_spending.assert_called_once_with(start_date, as_of_date, user)
    data_gateway.get_top_category.assert_called_once_with(start_date, as_of_date, user)


@pytest.mark.parametrize(
    "total, expected_average, category_stats",
    [
        (120.0, 4.0, CategoryStats(CategoryData(id=1, name="Groceries"), 75.0)),
        (100.0, 100.0 / 30, CategoryStats(CategoryData(id=2, name="Transport"), 60.0)),
        (0.0, 0.0, CategoryStats(CategoryData(id=3, name="Other"), 0.0)),
    ],
)
def test_assemble_returns_gateway_values_and_daily_average(
    assembler: Last30DayStatAssembler,
    data_gateway: Mock,
    total: float,
    expected_average: float,
    category_stats: CategoryStats,
):
    data_gateway.get_total_spending.return_value = total
    data_gateway.get_top_category.return_value = category_stats

    statistics = assembler.assemble(date(2026, 1, 30), UserData(id=1, name="alice"))

    assert statistics.spending_total == total
    assert statistics.dayly_average == pytest.approx(expected_average)
    assert statistics.top_category == category_stats


def test_assemble_returns_no_category_when_there_are_no_spendings(
    assembler: Last30DayStatAssembler, data_gateway: Mock
):
    data_gateway.get_total_spending.return_value = 0.0
    data_gateway.get_top_category.side_effect = NoSpendingsError()

    statistics = assembler.assemble(date(2026, 1, 30), UserData(id=1, name="alice"))

    assert statistics.spending_total == 0.0
    assert statistics.dayly_average == 0.0
    assert statistics.top_category is None


@pytest.mark.parametrize("method", ["get_total_spending", "get_top_category"])
def test_assemble_propagates_gateway_errors(
    assembler: Last30DayStatAssembler, data_gateway: Mock, method: str
):
    getattr(data_gateway, method).side_effect = ValueError("Gateway error")

    with pytest.raises(ValueError, match="Gateway error"):
        assembler.assemble(date(2026, 1, 30), UserData(id=1, name="alice"))