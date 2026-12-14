# Spendings

Spendings is a web application for tracking personal expenses. It helps users organize spending by category and review their expenses over time.

## Installation

The project is currently developed with Python 3.12.16.

For local development, run Django's development server:

```bash
git clone https://github.com/Graf-Riesenrad/Spendings.git
cd Spendings
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

The development server is for local use only, not production.

The local configuration uses SQLite and stores its database in `db.sqlite3`. No environment variables are required for the local setup.

## Usage

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/), register an account, and log in. Create spending categories, then record expenses with a date, description, amount, and category. Use the home page and the monthly and yearly overviews to review spending, or filter entries by date, amount, category, and description. Account settings include changing your password.

## License

Spendings is licensed under the GNU General Public License v3.0 only (`GPL-3.0-only`). You may use, modify, and redistribute the software under its terms. See the [official license text](https://www.gnu.org/licenses/gpl-3.0.html).
