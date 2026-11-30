import {
    getAllWorkLogs, ownsScheduledItem, addWorkLog,
    modifyWorkLog, removeWorkLog
} from '../models/workLogModel.js';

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
    if (!(await validScheduledItem(req))) {
        return res.status(400).json({ error: 'Invalid scheduled task' });
    }
    const result = await addWorkLog({ ...req.body, user_id: req.user.user_id });
    if (!result) return res.sendStatus(400);
    res.status(201).json({
        message: 'Work log created successfully', log_id: result.log_id
    });
};

export const putWorkLog = async (req, res) => {
    if (!(await validScheduledItem(req))) {
        return res.status(400).json({ error: 'Invalid scheduled task' });
    }
    const updated = await modifyWorkLog(req.body, req.params.id, req.user.user_id);
    if (!updated) return res.sendStatus(404);
    res.json({ message: 'Work log updated successfully' });
};

export const deleteWorkLog = async (req, res) => {
    const deleted = await removeWorkLog(req.params.id, req.user.user_id);
    if (!deleted) return res.sendStatus(404);
    res.json({ message: 'Work log deleted successfully' });
};
