const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(
    path.join(__dirname, '../../../static/js/home-view/home-view.js'),
    'utf8'
);

const IDS = [
    'total-spent', 'daily-average', 'daily-average-description', 
    'top-category', 'top-category-amount', 'total-spent-description', 
    'statistics-error'
];

async function loadStatistics(response, failure) {
    const elements = Object.fromEntries(IDS.map(id => [id, { textContent: '' }]));
    const document = { getElementById: id => elements[id] };
    const errors = [];
    let ready;
    let request;

    function $(element) {
        assert.equal(element, document);
        return { ready: callback => { ready = callback; } };
    }
    $.ajax = async options => {
        request = options;
        if (failure) throw failure;
        return response;
    };

    class FixedDate extends Date {
        constructor() {
            super(2026, 0, 2, 12);
        }
    }

    const context = {
        document, $, Date: FixedDate,
        console: { error: (...args) => errors.push(args) }
    };
    vm.runInNewContext(script, context);
    await ready();
    return { elements, request, errors, fetchStatistics: context.fetchStatistics };
}

test('loads statistics for the local date and displays the category', async () => {
    const { elements, request, fetchStatistics } = await loadStatistics({
        statistics: {
            spending_total: 123.5,
            dayly_average: 4.116,
            top_category: {
                top_category: { id: 1, name: 'Groceries' },
                spent_by_this_category: 80.5
            }
        }
    });

    assert.equal(request.url, '/statistics/last-30-days');
    assert.equal(request.data.as_of_date, '2026-01-02');
    assert.equal(elements['total-spent'].textContent, 'CHF 123.50');
    assert.equal(elements['daily-average'].textContent, 'CHF 4.12');
    assert.equal(elements['top-category'].textContent, 'Groceries');
    assert.equal(elements['top-category-amount'].textContent, 'CHF 80.50 in the last 30 days');
    assert.equal(elements['statistics-error'].textContent, '');

    const stats = await fetchStatistics();
    assert.deepEqual(Array.from(Object.keys(stats)).sort(), ['dailyAverage', 'spendingTotal', 'topCategory']);
    assert.equal(stats.spendingTotal, 123.5);
    assert.equal(stats.dailyAverage, 4.116);
    assert.deepEqual(Array.from(Object.keys(stats.topCategory)).sort(), ['amount', 'name']);
    assert.equal(stats.topCategory.name, 'Groceries');
    assert.equal(stats.topCategory.amount, 80.5);
});

test('shows an empty state when there are no spendings', async () => {
    const { elements, fetchStatistics } = await loadStatistics({
        statistics: { spending_total: 0, dayly_average: 0, top_category: null }
    });

    assert.equal(elements['total-spent'].textContent, 'CHF 0.00');
    assert.equal(elements['daily-average'].textContent, 'CHF 0.00');
    assert.equal(elements['top-category'].textContent, 'No spendings');
    assert.equal(elements['top-category-amount'].textContent, '');
    assert.equal((await fetchStatistics()).topCategory, null);
});

test('shows and logs an API error instead of leaving loading values', async () => {
    const failure = new Error('Request failed');
    const { elements, errors } = await loadStatistics(null, failure);

    assert.equal(elements['total-spent'].textContent, '-');
    assert.equal(elements['total-spent-description'].textContent, '');
    assert.equal(elements['daily-average'].textContent, '-');
    assert.equal(elements['daily-average-description'].textContent, '');
    assert.equal(elements['top-category'].textContent, '-');
    assert.equal(elements['top-category-amount'].textContent, '');
    assert.equal(elements['statistics-error'].textContent, 'Could not load statistics. Please reload the page.');
    assert.equal(errors[0][1], failure);
});
