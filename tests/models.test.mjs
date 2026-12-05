import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

async function loadModel(filename, result = { affectedRows: 1, insertId: 10 }) {
    const calls = [];
    globalThis.__testPool = {
        execute: async (sql, params) => {
            assert.equal((sql.match(/\?/g) || []).length, params.length, `${filename} parameter binding count mismatch`);
            assert.ok(params.every(p => p !== undefined), `${filename} contains undefined MySQL parameter`);
            calls.push({ sql, params });
            return [result, []];
        }
    };
    const file = path.join(root, 'backend/src/models', filename);
    const source = readFileSync(file, 'utf8').replace("import pool from '../database.js';", 'const pool = globalThis.__testPool;');
    const module = await import(`data:text/javascript,${encodeURIComponent(source)}`);
    return { module, calls };
}

test('group model creates/edits/deletes with parameterized user-scoped SQL', async () => {
    const { module, calls } = await loadModel('groupModel.js');
    const g = { group_type: 'course', group_name: 'Programming', group_code: 'COS10009' };
    const id = await module.addGroup(g, 7);
    assert.equal(id, 10);
    assert.equal(calls[0].params[0], 7);
    assert.equal(await module.modifyGroup(g, 10, 7), true);
    assert.deepEqual(calls[1].params.slice(-2), [10, 7]);
    assert.equal(await module.removeGroup(10, 7), true);
    assert.deepEqual(calls[2].params, [10, 7]);
});

test('scheduled items use bound group_id for INSERT/UPDATE', async () => {
    const { module, calls } = await loadModel('scheduledItemModel.js');
    const item = { user_id: 7, title: 'Lecture', item_type: 'Class', group_id: 10,
        category_id: 1, subcategory_id: null, time_of_day: 'Morning',
        start_date: '2026-03-11T09:00', end_date: null };
    await module.addScheduledItem(item);
    assert.equal(calls[0].params[3], 10);
    assert.equal(calls[0].params.length, 9);
    await module.modifyScheduledItem(item, 22, 7);
    assert.equal(calls[1].params[2], 10);
    assert.deepEqual(calls[1].params.slice(-2), [22, 7]);
});

test('work log INSERT/UPDATE bind group and activity name, queries filter user ID', async () => {
    const { module, calls } = await loadModel('workLogModel.js');
    const log = { user_id: 7, work_date: '2026-03-11', hours: 2, time_of_day: 'Morning',
        description: 'First lecture', category_id: 1, subcategory_id: 2,
        scheduled_item_id: null, group_id: 10, activity_name: 'Deliver Lectures' };
    await module.addWorkLog(log);
    assert.equal(calls[0].params.length, 10);
    assert.deepEqual(calls[0].params.slice(-2), [10, 'Deliver Lectures']);
    await module.modifyWorkLog(log, 15, 7);
    assert.deepEqual(calls[1].params.slice(-4), [10, 'Deliver Lectures', 15, 7]);
    assert.match(calls[1].sql, /user_id = \?/);
});
