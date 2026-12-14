
import { initFilterformValidation } from "./filter-form-validate.js";
import { renderSpendingsTbody } from "../render-spendings-tbody.js";
import { initWhitespaceStripping, cleanAmount, cleanDescription } from "../strip-field-whitespace.js";
import { SPENDING_URLS } from "../spending/spending-urls.js";


const FILTER_FORM_ID = 'filter-form';

$(document).ready(function() {
    prepareFilterForm();
    updateSpendings();
    initWhitespaceStripping('id_min_amount', cleanAmount);
    initWhitespaceStripping('id_max_amount', cleanAmount);
    initWhitespaceStripping('id_description', cleanDescription);
    
    const form = document.getElementById(FILTER_FORM_ID);
    form.addEventListener('change', updateSpendings);
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        updateSpendings();
    });
});

function prepareFilterForm() {
    initFilterformValidation(FILTER_FORM_ID);

    const today = new Date();
    
    const startOfMonth = dateFns.startOfMonth(today);
    const startDate = dateFns.subMonths(startOfMonth, 2);
    const endDate = today;

    const startDateInput = document.getElementById('id_start_date');
    const endDateInput = document.getElementById('id_end_date');

    startDateInput.value = dateFns.format(startDate, "yyyy-MM-dd");
    endDateInput.value = dateFns.format(endDate, "yyyy-MM-dd");
};

async function updateSpendings() {
    const form = document.getElementById(FILTER_FORM_ID);
    if (!$(form).valid()){
        clearSpendingsTable();
        return;
    }

    const spendings = await fetchSpendings();
    const spendingsCount = spendings.length;
    console.log(`Fetched ${spendingsCount} spendings`);

    const tbody = renderSpendingsTbody(spendings);
    tbody.id = 'spendings-table-body';
    const tableBody = document.getElementById('spendings-table-body');
    tableBody.replaceWith(tbody);
};

async function fetchSpendings() {
    const startDate = document.getElementById('id_start_date').value;
    const endDate = document.getElementById('id_end_date').value;

    const isoStartDate = dateFns.format(new Date(startDate), 'yyyy-MM-dd');
    const isoEndDate = dateFns.format(new Date(endDate), 'yyyy-MM-dd');
    
    const filterData = {
        start_date: isoStartDate,
        end_date: isoEndDate    
    };
    
    const categorySelect = document.getElementById('id_categories');
    const categoryIds = Array.from(categorySelect.selectedOptions).map(option => option.value);

    if (categoryIds.length > 0)
        filterData.categories = categoryIds;


    const description = document.getElementById('id_description').value.trim();
    if (description)
        filterData.description = description;
    
    const minAmount = document.getElementById('id_min_amount').value.trim();
    if (minAmount)
        filterData.min_amount = minAmount;

    const maxAmount = document.getElementById('id_max_amount').value.trim();
    if (maxAmount)
        filterData.max_amount = maxAmount;

    try {
        const data = await $.ajax({
            type: "GET",
            url: SPENDING_URLS.get,
            dataType: "json",
            data: filterData,
            traditional: true
        });
        return data.spendings;

    } catch (xhr) {
        console.error("Error status:", xhr.status);
        console.error("Error response:", xhr.responseText);
        alert("Error loading spendings. Check console.");
        throw xhr;
    }
}

function clearSpendingsTable() {
    const tableBody = document.getElementById('spendings-table-body');
    console.log("Clearing spendings table");
    if (tableBody) 
        tableBody.innerHTML = '';
}