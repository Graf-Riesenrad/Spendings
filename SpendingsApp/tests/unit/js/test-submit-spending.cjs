const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(
    path.join(__dirname, '../../../static/js/spending/submit-spending.js'),
    'utf8'
).replace(/^import .*;\s*$/gm, '');

function createSubmission(post, refreshRecent = async () => {}) {
    const calls = [];
    const form = { reset: () => calls.push('reset') };
    const document = { getElementById: () => form };
    function $(element) {
        return element === document ? { ready: () => {} } : { valid: () => true };
    }
    $.ajax = post;

    const context = {
        document, $, FormData: class {},
        SPENDING_URLS: { post: '/spending/post' },
        updateStatistics: () => calls.push('statistics'),
        updateMonthlyChart: () => calls.push('monthly chart'),
        updateRecentSpendings: () => {
            calls.push('recent');
            return refreshRecent();
        },
        showMessageBox: message => calls.push(message),
        console
    };
    vm.runInNewContext(script, context);
    return { calls, submit: context.executeSubmit };
}

test('refreshes statistics, monthly chart and recent spendings only after a successful submission', async () => {
    let resolvePost;
    const view = createSubmission(() => new Promise(resolve => { resolvePost = resolve; }));
    const submission = view.submit();
    assert.deepEqual(view.calls, []);
    resolvePost({});
    await submission;
    assert.deepEqual(view.calls, ['reset', 'statistics', 'monthly chart', 'recent']);
});

test('does not refresh or reset after a failed submission', async () => {
    const view = createSubmission(async () => { throw new Error('POST failed'); });
    await view.submit();
    assert.deepEqual(view.calls, ['Error submitting spending. Please check the console for details.']);
});

test('reports recent-list refresh failure separately from the successful submission', async () => {
    const view = createSubmission(async () => ({}), async () => { throw new Error('Refresh failed'); });
    await view.submit();
    assert.deepEqual(view.calls, [
        'reset',
        'statistics',
        'monthly chart',
        'recent',
        'Spending submitted, but recent spendings could not be refreshed.'
    ]);
});
