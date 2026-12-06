

class NoSpendingsError(Exception):
    def __init__(self, message: str = "No spendings found for the last 30 days"):
        super().__init__(message)