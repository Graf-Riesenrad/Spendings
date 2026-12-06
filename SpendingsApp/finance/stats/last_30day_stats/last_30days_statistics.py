
from dataclasses import dataclass
from typing import Optional

from ...category_data import CategoryData

@dataclass
class CategoryStats:
    def __post_init__(self):
        if self.spent_by_this_category < 0:
            raise ValueError("Spent by this category cannot be negative")

    top_category: CategoryData
    spent_by_this_category: float

@dataclass
class Last30DayStatistics:
    def __post_init__(self):
        if self.spending_total < 0:
            raise ValueError("Spending total cannot be negative")
        
        if self.dayly_average < 0:
            raise ValueError("Daily average cannot be negative")

    spending_total: float
    dayly_average: float
    top_category: Optional[CategoryStats]