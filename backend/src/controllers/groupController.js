import { getAllGroups, addGroup, modifyGroup, removeGroup } from '../models/groupModel.js';
import { parseId } from '../utils/validation.js';

function parseGroup(input) {
    const body = input && typeof input === 'object' ? input : {};
    const type = typeof body.group_type === 'string' ? body.group_type.trim() : '';
    const name = typeof body.group_name === 'string' ? body.group_name.trim() : '';
    const code = typeof body.group_code === 'string' ? body.group_code.trim() : '';
    if (!['course', 'project', 'other'].includes(type) ||
        !name || name.length > 255 || code.length > 100) return null;
    return { group_type: type, group_name: name, group_code: code || null };
}

export const getGroups = async (req, res) => {
    res.json(await getAllGroups(req.user.user_id));
};

export const postGroup = async (req, res) => {
    const group = parseGroup(req.body);
    if (!group) return res.status(400).json({ error: 'Enter a valid group type and name' });
    try {
        const id = await addGroup(group, req.user.user_id);
        res.status(201).json({ group_id: id, message: 'Group created' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'A group with this code already exists' });
        throw error;
    }
};

export const putGroup = async (req, res) => {
    const id = parseId(req.params.id);
    const group = parseGroup(req.body);
    if (!id || !group) return res.status(400).json({ error: 'Invalid group' });
    try {
        const updated = await modifyGroup(group, id, req.user.user_id);
        if (!updated) return res.status(404).json({ error: 'Group not found' });
        res.json({ message: 'Group updated' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'A group with this code already exists' });
        throw error;
    }
};

export const deleteGroup = async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid group ID' });
    const deleted = await removeGroup(id, req.user.user_id);
    if (!deleted) return res.status(404).json({ error: 'Group not found' });
    // Foreign keys use ON DELETE SET NULL: existing tasks and logs are retained.
    res.json({ message: 'Group deleted; existing activities were kept' });
};
