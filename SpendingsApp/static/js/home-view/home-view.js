

const LOCALE = 'de-CH'
const TOTAL_SPENT_ID = 'total-spent';
const DAILY_AVERAGE_ID = 'daily-average';
const TOP_CATEGORY_ID = 'top-category';
const TOP_CATEGORY_AMOUNT_ID = 'top-category-amount';
const STATISTICS_ERROR_ID = 'statistics-error';
const TOTAL_SPENT_DESCRIPTION_ID = 'total-spent-description';
const DAILY_AVERAGE_DESCRIPTION_ID = 'daily-average-description';

async function updateStatistics() {
    const error = document.getElementById(STATISTICS_ERROR_ID);
    
    try {
        const stats = await fetchStatistics();
        renderStatistics(stats);
        error.textContent = '';
    } catch (problem) {
        console.error('Error loading statistics:', problem);
        showError('Could not load statistics. Please reload the page.');
    }
}

async function fetchStatistics() {
    const response = await $.ajax({
        url: '/statistics/last-30-days',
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

function showError(message) {
    const error = document.getElementById(STATISTICS_ERROR_ID);
    document.getElementById(TOTAL_SPENT_ID).textContent = '-';
    document.getElementById(TOTAL_SPENT_DESCRIPTION_ID).textContent = '';
    document.getElementById(DAILY_AVERAGE_ID).textContent = '-';
    document.getElementById(DAILY_AVERAGE_DESCRIPTION_ID).textContent = '';
    document.getElementById(TOP_CATEGORY_ID).textContent = '-';
    error.textContent = message;
}

$(document).ready(updateStatistics);
