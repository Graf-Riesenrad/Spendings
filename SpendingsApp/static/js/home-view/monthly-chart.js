
const MONTHLY_TOTALS_URL = '/statistics/monthly-totals';
const MONTH_COUNT = 12;
const MONTHLY_CHART_ID = 'monthly-spending-chart';

let chart;
let latestRequest = 0;

export async function updateMonthlyChart() {
    const request = ++latestRequest;
    setStatus('Loading monthly expenses...', false);

    try {
        if (typeof Chart === 'undefined') {
            throw new Error('Chart.js is not available.');
        }

        const totals = await fetchMonthlyTotals();
        if (request !== latestRequest) 
            return;

        renderChart(totals);
        setStatus('Monthly expenses in CHF for the last 12 months.', false);
    } catch (error) {
        console.error('Error loading monthly expenses:', error);
        if (request !== latestRequest) 
            return;

        let message;
        if (chart)
            message = 'Could not update monthly expenses. Displayed values may be out of date.';
        else
            message = 'Could not load monthly expenses. Please reload the page.';

        setStatus(message, true);
    }
}

async function fetchMonthlyTotals() {
    const today = getPreviousMonth();
    const response = await $.ajax({
        url: MONTHLY_TOTALS_URL,
        dataType: 'json',
        data: {
            year: today.getFullYear(),
            month: today.getMonth() + 1,
            month_count: MONTH_COUNT
        }
    });
    return response.monthly_totals;
}

function getPreviousMonth() {
    const today = new Date();
    const previousMonth = new Date();
    if (today.getMonth() === 0) {
        previousMonth.setFullYear(today.getFullYear() - 1);
        previousMonth.setMonth(11);
    } else {
        previousMonth.setMonth(today.getMonth() - 1);
    }
    return previousMonth;
}

function renderChart(totals) {
    const labels = totals.map(total =>
        new Date(total.year, total.month - 1, 1).toLocaleDateString('en-GB', {
            month: 'short',
            year: 'numeric'
        })
    );
    const amounts = totals.map(total => total.total);

    if (chart) {
        chart.data.labels = labels;
        chart.data.datasets[0].data = amounts;
        chart.update();
        return;
    }

    chart = new Chart(document.getElementById(MONTHLY_CHART_ID), {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Expenses (CHF)',
                data: amounts,
                backgroundColor: '#7B24D2'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { ticks: { color: '#adb5bd' } },
                y: { beginAtZero: true, ticks: { color: '#adb5bd' } }
            },
            plugins: { legend: { labels: { color: '#adb5bd' } } }
        }
    });
}

function setStatus(message, isError) {
    const status = document.getElementById('monthly-chart-status');
    status.textContent = message;
    status.classList.toggle('text-danger', isError);
    status.classList.toggle('text-muted', !isError);
}

$(document).ready(updateMonthlyChart);
