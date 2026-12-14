from collections import defaultdict
from datetime import date
from unittest.mock import Mock

import pytest

from SpendingsApp.finance.stats.monthly_total.monthly_total_calculator import (
    MonthlyTotal,
    MonthlyTotalCalculator,
)
from SpendingsApp.finance.stats.monthly_total.monthly_total_data_gateway import (
    MonthlyTotalDataGateway,
)
from SpendingsApp.finance.user_data import UserData


class MonthlyTotalGatewayStub(MonthlyTotalDataGateway):
    def __init__(self, amounts: dict[tuple[int, int], float]):
        self.requests = []
        self.amounts = amounts

    def get_monthly_total(self, user: UserData, month: int, year: int) -> float:
        self.requests.append((user, month, year))
        return self.amounts[year, month]


@pytest.fixture
def gateway() -> Mock:
    return Mock(spec=MonthlyTotalDataGateway)


@pytest.fixture
def calculator(gateway: Mock) -> MonthlyTotalCalculator:
    return MonthlyTotalCalculator(gateway)


@pytest.mark.parametrize(
    "last_month, month_count, expected_totals",
    [
        (date(2026, 1, 31), 1, 
         [MonthlyTotal(month=1, year=2026, total=200.0)]),
        (date(2026, 1, 31), 2, 
         [MonthlyTotal(month=12, year=2025, total=500.5), MonthlyTotal(month=1, year=2026, total=10.0)]),
        (date(2026, 1, 31), 3, 
         [MonthlyTotal(month=11, year=2025, total=300.0), MonthlyTotal(month=12, year=2025, total=500.5), MonthlyTotal(month=1, year=2026, total=7377.0)]),
    ],
)
def test_calculate_returns_right_monthly_totals(
        last_month: date, 
        month_count: int, 
        expected_totals: list[MonthlyTotal]):
    amounts: dict[tuple[int, int], float] = {}
    for total in expected_totals:
        amounts[total.year, total.month] = total.total
    gateway = MonthlyTotalGatewayStub(amounts)
    calculator = MonthlyTotalCalculator(gateway)
    
    user = UserData(id=7, name="alice")
    totals = calculator.calculate(user, last_month, month_count)

    assert len(totals) == len(expected_totals)
    for expected_total in expected_totals:
        assert expected_total in totals



@pytest.mark.parametrize(
    "last_month, expected_months",
    [
        (date(2026, 1, 31), [(2025, 12), (2026, 1)]),
        (date(2022, 3, 15), [(2022, 2), (2022, 3)]),
        (date(2026, 1, 31), [(2025, 10), (2025, 11), (2025, 12), (2026, 1)]),
    ],
)
def test_calculate_passes_right_months_to_gateway(
    last_month: date, expected_months: list[tuple[int, int]]
):
    gateway = MonthlyTotalGatewayStub(defaultdict(float))
    calculator = MonthlyTotalCalculator(gateway)
    user = UserData(id=7, name="alice")

    month_count = len(expected_months)
    calculator.calculate(user, last_month, month_count)

    actual_months = [(year, month) for _, month, year in gateway.requests]
    assert sorted(actual_months) == sorted(expected_months)


@pytest.mark.parametrize(
    "user",
    [UserData(id=1, name="alice"), UserData(id=42, name="bob")],
)
def test_calculate_passes_right_user_to_gateway_for_each_month(user: UserData):
    gateway = MonthlyTotalGatewayStub({(2025, 12): 10.0, (2026, 1): 20.0})
    calculator = MonthlyTotalCalculator(gateway)

    calculator.calculate(user, date(2026, 1, 15), 2)


    assert sorted(gateway.requests) == [
        (user, 1, 2026),
        (user, 12, 2025),
    ]


@pytest.mark.parametrize(
    "last_month,month_count, expected_first_year, expected_first_month",
    [(date(2026, 1, 31), 3, 2025, 11), 
     (date(2024, 4, 30), 24, 2022, 5),
     (date(2025, 12, 31), 1, 2025, 12)],
)
def test_calculate_accepts_month_count_boundaries(
    calculator: MonthlyTotalCalculator,
    gateway: Mock,
    last_month: date,
    month_count: int,
    expected_first_year: int,
    expected_first_month: int,
):
    total = 10.0
    gateway.get_monthly_total.return_value = total

    user = UserData(id=2, name="bob")
    totals = calculator.calculate(user, last_month, month_count)

    assert len(totals) == month_count
    expected_first = MonthlyTotal(month=expected_first_month, year=expected_first_year, total=total)
    expected_last = MonthlyTotal(month=last_month.month, year=last_month.year, total=total)
    assert totals[0] == expected_first
    assert totals[-1] == expected_last
    assert gateway.get_monthly_total.call_count == month_count


@pytest.mark.parametrize("month_count", [-1, 0, 25])
def test_calculate_rejects_out_of_range_month_counts(
    calculator: MonthlyTotalCalculator, gateway: Mock, month_count: int
):
    with pytest.raises(ValueError):
        calculator.calculate(UserData(id=1, name="alice"), date(2026, 1, 1), month_count)

    gateway.get_monthly_total.assert_not_called()


def test_calculate_rejects_ranges_before_year_one(
    calculator: MonthlyTotalCalculator, gateway: Mock
):
    with pytest.raises(ValueError, match="before year 1"):
        calculator.calculate(UserData(id=1, name="alice"), date(1, 1, 1), 2)

    gateway.get_monthly_total.assert_not_called()


def test_calculate_accepts_january_of_year_one(
    calculator: MonthlyTotalCalculator, gateway: Mock
):
    gateway.get_monthly_total.return_value = 0.0
    user = UserData(id=1, name="alice")

    totals = calculator.calculate(user, date(1, 1, 1), 1)

    assert totals == [MonthlyTotal(month=1, year=1, total=0.0)]
    gateway.get_monthly_total.assert_called_once_with(user, 1, 1)


def test_calculate_propagates_gateway_errors(calculator: MonthlyTotalCalculator, gateway: Mock):
    gateway.get_monthly_total.side_effect = RuntimeError("Gateway error")

    with pytest.raises(RuntimeError, match="Gateway error"):
        calculator.calculate(UserData(id=1, name="alice"), date(2026, 1, 1), 1)
