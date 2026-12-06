import pool from '../database.js';

export const getAllGroups = async (userId) => {
    const [rows] = await pool.execute(`
        SELECT group_id, group_type, group_name, group_code
        FROM activity_groups WHERE user_id = ?
        ORDER BY group_name, group_id
    `, [userId]);
    return rows;
};

export const ownsGroup = async (groupId, userId) => {
    const [rows] = await pool.execute(
        'SELECT 1 FROM activity_groups WHERE group_id = ? AND user_id = ? LIMIT 1',
        [groupId, userId]
    );
    return rows.length > 0;
};

export const addGroup = async (group, userId) => {
    const [result] = await pool.execute(`
        INSERT INTO activity_groups (user_id, group_type, group_name, group_code)
        VALUES (?, ?, ?, ?)
    `, [userId, group.group_type, group.group_name, group.group_code]);
    return result.insertId;
};

export const modifyGroup = async (group, id, userId) => {
    const [result] = await pool.execute(`
        UPDATE activity_groups
        SET group_type = ?, group_name = ?, group_code = ?
        WHERE group_id = ? AND user_id = ?
    `, [group.group_type, group.group_name, group.group_code, id, userId]);
    return result.affectedRows > 0;
};

export const removeGroup = async (id, userId) => {
    const [result] = await pool.execute(
        'DELETE FROM activity_groups WHERE group_id = ? AND user_id = ?',
        [id, userId]
    );
    return result.affectedRows > 0;
};
