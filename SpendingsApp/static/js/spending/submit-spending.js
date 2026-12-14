
import { updateRecentSpendings } from './update-recent-spendings.js';
import { initSpendingFormValidation } from './spending-form-validation.js';
import { showMessageBox } from '../messaging/show-message-box.js';
import { initWhitespaceStripping, cleanAmount, cleanDescription } from '../strip-field-whitespace.js';
import { SPENDING_URLS } from './spending-urls.js';
import { updateStatistics } from '../home-view/thirty-day-statistics.js';
import { updateMonthlyChart } from '../home-view/monthly-chart.js';


const SPENDING_FORM_ID = 'submit-spending-form';

$(document).ready(function() {
    const form = document.getElementById(SPENDING_FORM_ID);
    if (!form) {
        console.error('Submit spending form not found — can not proceed.');
        return;
    }
    
    initSpendingFormValidation(SPENDING_FORM_ID);
    initWhitespaceStripping('id_amount', cleanAmount);
    initWhitespaceStripping('id_description', cleanDescription);


    form.addEventListener('submit', async function(event) {
        event.preventDefault();
        await executeSubmit();
    });
});

async function executeSubmit() {
    const form = document.getElementById(SPENDING_FORM_ID);
    if (!form || !$(form).valid()) {
        console.log('Form not found or invalid');
        return;
    }

    try {
        await sendSpendingToServer();
    } catch (error) {
        showMessageBox("Error submitting spending. Please check the console for details.", 'error');
        return;
    }

    resetSpendingForm();
    updateStatistics();
    updateMonthlyChart();
    updateRecentSpendings().catch(() => {
        showMessageBox("Spending submitted, but recent spendings could not be refreshed.", 'error');
    });
}

function resetSpendingForm() {
    const form = document.getElementById(SPENDING_FORM_ID);
    if (form) {
        form.reset();
    }
}

function sendSpendingToServer() {
    var formData = new FormData(document.getElementById(SPENDING_FORM_ID));
    
    return $.ajax({
        type: "POST",
        url: SPENDING_URLS.post,
        data: formData,
        processData: false,
        contentType: false,
        success: function(data) {
            console.log("Spending submitted successfully:", data);
        },
        error: function(xhr, status, error) {
            console.error("Error status:", xhr.status);
            console.error("Error response:", xhr.responseText);
            console.error("Error message:", error);
        }
    });
}
