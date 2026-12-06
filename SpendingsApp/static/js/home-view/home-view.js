

const STATISTICS_URL = '/statistics/last-30-days';

const LOCALE = 'de-CH'
const TOTAL_SPENT_ID = 'total-spent';
const DAILY_AVERAGE_ID = 'daily-average';
const TOP_CATEGORY_ID = 'top-category';
const TOP_CATEGORY_AMOUNT_ID = 'top-category-amount';
const STATISTICS_ERROR_ID = 'statistics-error';
const STATISTICS_LOADER_ID = 'statistics-loader';

let latestRequest = 0;
let hasStatistics = false;

class StatsLoader {
    constructor(LOADER_ID) {
        this.loader = document.getElementById(LOADER_ID);
    }
    
    show() {
        this.loader.classList.remove('d-none');
    }
    
    hide() {
        this.loader.classList.add('d-none');
    }
}

const loader = new StatsLoader(STATISTICS_LOADER_ID);


export async function updateStatistics() {
    const request = ++latestRequest;
    const error = document.getElementById(STATISTICS_ERROR_ID);
    loader.show();
    
    try {
        const stats = await fetchStatistics();
        if (request !== latestRequest) 
            return;
        renderStatistics(stats);
        hasStatistics = true;
        error.textContent = '';
    } catch (problem) {
        console.error('Error loading statistics:', problem);
        if (request !== latestRequest) 
            return;
        showError();
    } finally {
        if (request === latestRequest) 
            loader.hide();
    }
}

async function fetchStatistics() {
    const response = await $.ajax({
        url: STATISTICS_URL,
        dataType: 'json',
        data: { as_of_date: today() }
    });
    
    const stats = response.statistics;
    const category = stats.top_category;
    return {
        spendingTotal: stats.spending_total,
        dailyAverage: stats.dayly_average,
        topCategory: category ? {
            name: category.top_category.name,
            amount: category.spent_by_this_category
        } : null
    };
}

function today() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function renderStatistics(stats) {
    document.getElementById(TOTAL_SPENT_ID).textContent = formatMoney(stats.spendingTotal);
    document.getElementById(DAILY_AVERAGE_ID).textContent = formatMoney(stats.dailyAverage);
    
    const category = stats.topCategory;
    if (category){
        document.getElementById(TOP_CATEGORY_ID).textContent = category.name;
        const amount = formatMoney(category.amount);
        document.getElementById(TOP_CATEGORY_AMOUNT_ID).textContent = `${amount} in the last 30 days`;
    } else {
        document.getElementById(TOP_CATEGORY_ID).textContent = 'No spendings';  
        document.getElementById(TOP_CATEGORY_AMOUNT_ID).textContent = '';
    }
}

function formatMoney(amount) {
    amount = amount.toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `CHF ${amount}`;
}

function showError() {
    const error = document.getElementById(STATISTICS_ERROR_ID);
    if (hasStatistics) {
        error.textContent = 'Could not update statistics. Displayed values may be out of date.';
        return;
    }

    document.getElementById(TOTAL_SPENT_ID).textContent = '-';
    document.getElementById(DAILY_AVERAGE_ID).textContent = '-';
    document.getElementById(TOP_CATEGORY_ID).textContent = '-';
    document.getElementById(TOP_CATEGORY_AMOUNT_ID).textContent = '';
    error.textContent = 'Could not load statistics. Please reload the page.';
}

$(document).ready(updateStatistics);
