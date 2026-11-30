import pool from '../database.js';

export const getAllWorkLogs = async (userId) => {
    const [rows] = await pool.execute(`
        SELECT w.log_id, u.name AS user_name,
               DATE_FORMAT(w.work_date, '%Y-%m-%d') AS work_date,
               w.hours, w.time_of_day, w.description,
               w.category_id, w.subcategory_id, w.scheduled_item_id,
               c.category_name, s.subcategory_name, si.title AS scheduled_item
        FROM work_logs w
        JOIN users u ON w.user_id = u.user_id
        JOIN categories c ON w.category_id = c.category_id
        LEFT JOIN subcategories s ON w.subcategory_id = s.subcategory_id
        LEFT JOIN scheduled_items si ON w.scheduled_item_id = si.item_id
            AND si.user_id = w.user_id
        WHERE w.user_id = ? AND w.deleted_flag = FALSE
        ORDER BY w.work_date DESC
    `, [userId]);
    return rows;
};

export const ownsScheduledItem = async (itemId, userId) => {
    const [rows] = await pool.execute(
        'SELECT 1 FROM scheduled_items WHERE item_id = ? AND user_id = ? LIMIT 1',
        [itemId, userId]
    );
    return rows.length > 0;
};

export const addWorkLog = async (log) => {
    const [result] = await pool.execute(`
        INSERT INTO work_logs (
            user_id, work_date, hours, time_of_day, description,
            category_id, subcategory_id, scheduled_item_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        log.user_id, log.work_date, log.hours, log.time_of_day,
        log.description, log.category_id,
        log.subcategory_id || null, log.scheduled_item_id || null
    ]);
    return result.affectedRows ? { log_id: result.insertId } : false;
};

export const modifyWorkLog = async (log, id, userId) => {
    const [result] = await pool.execute(`
        UPDATE work_logs
        SET work_date = ?, hours = ?, time_of_day = ?, description = ?,
            category_id = ?, subcategory_id = ?, scheduled_item_id = ?
        WHERE log_id = ? AND user_id = ? AND deleted_flag = FALSE
    `, [
        log.work_date, log.hours, log.time_of_day, log.description,
        log.category_id, log.subcategory_id || null,
        log.scheduled_item_id || null, id, userId
    ]);
    return result.affectedRows > 0;
};

export const removeWorkLog = async (id, userId) => {
    const [result] = await pool.execute(`
        UPDATE work_logs SET deleted_flag = TRUE
        WHERE log_id = ? AND user_id = ? AND deleted_flag = FALSE
    `, [id, userId]);
    return result.affectedRows > 0;
};
