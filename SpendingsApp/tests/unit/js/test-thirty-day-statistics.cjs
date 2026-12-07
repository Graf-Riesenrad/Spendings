const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(
    path.join(__dirname, '../../../static/js/home-view/thirty-day-statistics.js'),
    'utf8'
);

const IDS = [
    'total-spent', 'daily-average', 'daily-average-description', 
    'top-category', 'top-category-amount', 'total-spent-description', 
    'statistics-error', 'statistics-loader'
];

function createStatisticsView(response, failure) {
    const elements = Object.fromEntries(IDS.map(id => [id, { textContent: '' }]));
    const loaderClasses = new Set(['d-none']);
    elements['statistics-loader'].classList = {
        add: name => loaderClasses.add(name),
        remove: name => loaderClasses.delete(name),
        contains: name => loaderClasses.has(name)
    };
    elements['total-spent-description'].textContent = 'Last 30 days';
    elements['daily-average-description'].textContent = 'Total / 30 days';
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
    vm.runInNewContext(script.replace('export async function', 'async function'), context);
    return {
        elements, errors, ready, $,
        get request() { return request; },
        fetchStatistics: context.fetchStatistics,
        updateStatistics: context.updateStatistics
    };
}

async function loadStatistics(response, failure) {
    const view = createStatisticsView(response, failure);
    const { ready } = view;
    await ready();
    return view;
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
    const view = await loadStatistics(null, failure);
    const { elements, errors } = view;

    assert.equal(elements['total-spent'].textContent, '-');
    assert.equal(elements['total-spent-description'].textContent, 'Last 30 days');
    assert.equal(elements['daily-average'].textContent, '-');
    assert.equal(elements['daily-average-description'].textContent, 'Total / 30 days');
    assert.equal(elements['top-category'].textContent, '-');
    assert.equal(elements['top-category-amount'].textContent, '');
    assert.equal(elements['statistics-error'].textContent, 'Could not load statistics. Please reload the page.');
    assert.equal(errors[0][1], failure);
    assert.equal(elements['statistics-loader'].classList.contains('d-none'), true);

    view.$.ajax = async () => ({
        statistics: { spending_total: 30, dayly_average: 1, top_category: null }
    });
    await view.updateStatistics();
    assert.equal(elements['total-spent'].textContent, 'CHF 30.00');
    assert.equal(elements['statistics-error'].textContent, '');
    assert.equal(elements['total-spent-description'].textContent, 'Last 30 days');
    assert.equal(elements['daily-average-description'].textContent, 'Total / 30 days');
});

test('keeps values visible during refresh and reports failure without losing them', async () => {
    const response = {
        statistics: { spending_total: 30, dayly_average: 1, top_category: null }
    };
    const view = await loadStatistics(response);
    let rejectRequest;
    view.$.ajax = () => new Promise((_resolve, reject) => { rejectRequest = reject; });

    const refresh = view.updateStatistics();
    assert.equal(view.elements['statistics-loader'].classList.contains('d-none'), false);
    assert.equal(view.elements['total-spent'].textContent, 'CHF 30.00');
    rejectRequest(new Error('Refresh failed'));
    await refresh;

    assert.equal(view.elements['statistics-loader'].classList.contains('d-none'), true);
    assert.equal(view.elements['total-spent'].textContent, 'CHF 30.00');
    assert.match(view.elements['statistics-error'].textContent, /out of date/);

    view.$.ajax = async () => response;
    await view.updateStatistics();
    assert.equal(view.elements['statistics-error'].textContent, '');
    assert.equal(view.elements['total-spent-description'].textContent, 'Last 30 days');
});

test('ignores older responses and keeps the loader visible for the latest request', async () => {
    const view = createStatisticsView();
    const pending = [];
    view.$.ajax = () => new Promise(resolve => pending.push(resolve));
    const initial = view.ready();
    const refresh = view.updateStatistics();

    pending[0]({ statistics: { spending_total: 10, dayly_average: 1, top_category: null } });
    await initial;
    assert.equal(view.elements['statistics-loader'].classList.contains('d-none'), false);
    assert.equal(view.elements['total-spent'].textContent, '');

    pending[1]({ statistics: { spending_total: 50, dayly_average: 2, top_category: null } });
    await refresh;
    assert.equal(view.elements['total-spent'].textContent, 'CHF 50.00');
    assert.equal(view.elements['statistics-loader'].classList.contains('d-none'), true);

    const older = view.updateStatistics();
    const newer = view.updateStatistics();
    pending[3]({ statistics: { spending_total: 90, dayly_average: 3, top_category: null } });
    await newer;
    pending[2]({ statistics: { spending_total: 70, dayly_average: 2, top_category: null } });
    await older;
    assert.equal(view.elements['total-spent'].textContent, 'CHF 90.00');
});
