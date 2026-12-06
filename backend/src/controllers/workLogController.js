import {
    getAllWorkLogs, ownsScheduledItem, addWorkLog,
    modifyWorkLog, removeWorkLog
} from '../models/workLogModel.js';
import { ownsGroup } from '../models/groupModel.js';
import { validOwnedGroup } from '../utils/validation.js';

const validScheduledItem = async (req) => {
    const itemId = req.body.scheduled_item_id;
    return itemId == null || itemId === '' ||
        await ownsScheduledItem(itemId, req.user.user_id);
};

export const getWorkLogs = async (req, res) => {
    const logs = await getAllWorkLogs(req.user.user_id);
    res.json(logs);
};

export const postWorkLog = async (req, res) => {
    if (!(await validOwnedGroup(req.body.group_id, req.user.user_id, ownsGroup))) {
        return res.status(400).json({ error: 'Invalid group for this account' });
    }
    if (!(await validScheduledItem(req))) {
        return res.status(400).json({ error: 'Invalid scheduled task' });
    }
    const name = req.body.activity_name;
    if (name != null && (typeof name !== 'string' || name.trim().length > 255)) {
        return res.status(400).json({ error: 'Activity name must be 255 characters or less' });
    }
    if (req.body.group_id && !name?.trim()) {
        return res.status(400).json({ error: 'Activity name is required for grouped work' });
    }
    const result = await addWorkLog({ ...req.body, activity_name: name?.trim() || null, user_id: req.user.user_id });
    if (!result) return res.sendStatus(400);
    res.status(201).json({
        message: 'Work log created successfully', log_id: result.log_id
    });
};

export const putWorkLog = async (req, res) => {
    if (!(await validOwnedGroup(req.body.group_id, req.user.user_id, ownsGroup))) {
        return res.status(400).json({ error: 'Invalid group for this account' });
    }
    if (!(await validScheduledItem(req))) {
        return res.status(400).json({ error: 'Invalid scheduled task' });
    }
    const name = req.body.activity_name;
    if (name != null && (typeof name !== 'string' || name.trim().length > 255)) {
        return res.status(400).json({ error: 'Activity name must be 255 characters or less' });
    }
    if (req.body.group_id && !name?.trim()) {
        return res.status(400).json({ error: 'Activity name is required for grouped work' });
    }
    const updated = await modifyWorkLog({ ...req.body, activity_name: name?.trim() || null }, req.params.id, req.user.user_id);
    if (!updated) return res.sendStatus(404);
    res.json({ message: 'Work log updated successfully' });
};

export const deleteWorkLog = async (req, res) => {
    const deleted = await removeWorkLog(req.params.id, req.user.user_id);
    if (!deleted) return res.sendStatus(404);
    res.json({ message: 'Work log deleted successfully' });
};
