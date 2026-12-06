import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
import { parseId, validOwnedGroup } from '../backend/src/utils/validation.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function createFrontend() {
    const elements = new Map();
    const writes = [];
    const ctx = vm.createContext({
        sessionStorage: { getItem: () => null },
        location: { hostname: 'localhost', href: '' },
        navigator: { clipboard: { writeText: async (text) => { writes.push(text); } } },
        document: {
            addEventListener: () => {},
            getElementById: (id) => {
                if (!elements.has(id)) elements.set(id, { innerHTML: '', value: '', textContent: '' });
                return elements.get(id);
            }
        },
        alert: () => {},
        confirm: () => true,
        window: { scrollTo: () => {} },
        console
    });
    vm.runInContext(readFileSync(path.join(root, 'frontend-app/js/app.js'), 'utf8'), ctx);
    return { ctx, elements, writes };
}

const sample = [
    { log_id: 1, group_id: 5, group_name: 'Programming', group_code: 'COS10009', activity_name: 'Deliver Lectures', hours: '2.0', work_date: '2026-03-11', time_of_day: 'Morning', description: 'Lecture A', category_id: 1, category_name: 'Good Teaching Quality' },
    { log_id: 2, group_id: 5, group_name: 'Programming', group_code: 'COS10009', activity_name: ' deliver lectures ', hours: '2.0', work_date: '2026-03-18', time_of_day: 'Morning', description: 'Lecture B', category_id: 1, category_name: 'Good Teaching Quality' },
    { log_id: 3, group_id: 5, group_name: 'Programming', group_code: 'COS10009', activity_name: 'Deliver Lectures', hours: '2.0', work_date: '2026-03-25', time_of_day: 'Morning', description: 'Lecture C', category_id: 1, category_name: 'Good Teaching Quality' },
    { log_id: 4, group_id: 5, group_name: 'Programming', group_code: 'COS10009', activity_name: 'Grading Assignments', hours: '3.0', work_date: '2026-03-24', time_of_day: 'Evening', description: 'Assignment marking', category_id: 1, category_name: 'Good Teaching Quality' },
    { log_id: 5, group_id: null, activity_name: null, hours: '1.5', work_date: '2026-03-22', time_of_day: 'Afternoon', description: 'General meeting', category_id: 3, category_name: 'Service', subcategory_name: 'Meetings' }
];

test('user IDs are validated before a group is used', async () => {
    assert.equal(parseId('5'), 5);
    assert.equal(parseId('0'), null);
    assert.equal(parseId('abc'), null);
    assert.equal(parseId('-1'), null);
    assert.equal(await validOwnedGroup('', 42, async () => false), true);
    assert.equal(await validOwnedGroup('5', 42, async (id, userId) => id === 5 && userId === 42), true);
    assert.equal(await validOwnedGroup('5', 9, async (id, userId) => id === 5 && userId === 42), false);
    assert.equal(await validOwnedGroup('bad', 42, async () => true), false);
});

test('COS10009 aggregates 3 lectures into 6 hours and 1 grading into 3 hours', async () => {
    const { ctx, elements, writes } = createFrontend();
    ctx.sampleReport = { work_logs: sample };
    vm.runInContext('renderReport(sampleReport)', ctx);
    const groups = vm.runInContext('reportGroups', ctx);
    const categories = vm.runInContext('reportCategories', ctx);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].hours, 9);
    assert.equal(groups[0].activities.size, 2);
    assert.equal(categories.length, 1);
    assert.equal(categories[0].hours, 1.5);
    const html = elements.get('reportResult').innerHTML;
    assert.match(html, /COS10009/);
    assert.match(html, /Deliver Lectures — 6 hours \(3 sessions\)/);
    assert.match(html, /Grading Assignments — 3 hours \(1 session\)/);
    assert.match(html, /Service/);
    await vm.runInContext('copyGroupReport(0)', ctx);
    assert.match(writes[0], /COS10009 - 9 hours total/);
    assert.match(writes[0], /Deliver Lectures - 6 hours \(3 sessions\)/);
    assert.match(writes[0], /Grading Assignments - 3 hours \(1 session\)/);
    await vm.runInContext('copyCategoryReport(0)', ctx);
    assert.match(writes[1], /Service/);
    assert.match(writes[1], /General meeting/);
});

test('empty reports and malicious text render safely', () => {
    const { ctx, elements } = createFrontend();
    ctx.report = { work_logs: [] };
    vm.runInContext('renderReport(report)', ctx);
    assert.match(elements.get('reportResult').innerHTML, /No work recorded/);
    ctx.report = { work_logs: [{ ...sample[0], group_name: '<script>alert(1)</script>', group_code: '', description: '<img src=x onerror=alert(1)>' }] };
    vm.runInContext('renderReport(report)', ctx);
    const html = elements.get('reportResult').innerHTML;
    assert.doesNotMatch(html, /<script>/);
    assert.doesNotMatch(html, /<img src/);
    assert.match(html, /&lt;script&gt;/);
    assert.match(html, /&lt;img/);
});

test('new backend routes and schema contain grouping changes', () => {
    const server = readFileSync(path.join(root, 'backend/src/server.js'), 'utf8');
    const schema = readFileSync(path.join(root, 'database/schema.sql'), 'utf8');
    const migration = readFileSync(path.join(root, 'database/migrations/001_activity_grouping.sql'), 'utf8');
    const groupModel = readFileSync(path.join(root, 'backend/src/models/groupModel.js'), 'utf8');
    const workModel = readFileSync(path.join(root, 'backend/src/models/workLogModel.js'), 'utf8');
    assert.match(server, /api\/groups/);
    assert.match(schema, /CREATE TABLE activity_groups/);
    assert.match(migration, /ADD COLUMN activity_name/);
    assert.match(migration, /ON DELETE SET NULL/);
    assert.match(groupModel, /WHERE group_id = \? AND user_id = \?/);
    assert.match(workModel, /w\.user_id = \?/);
});
