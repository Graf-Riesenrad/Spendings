const status = document.getElementById('category-chart-status');

if (typeof Chart === 'undefined') {
    console.error('Chart.js is not available.');
    status.textContent = 'Could not load the example category chart. Please reload the page.';
    status.classList.replace('text-muted', 'text-danger');
} else {
    new Chart(document.getElementById('category-spending-chart'), {
        type: 'bar',
        data: {
            labels: [
                'Rent', 'Groceries', 'Transport', 'Restaurants', 'Insurance',
                'Shopping', 'Utilities', 'Entertainment', 'Health', 'Other'
            ],
            datasets: [{
                label: 'Expenses (CHF)',
                data: [1450, 620, 340, 280, 240, 190, 160, 130, 95, 70],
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
