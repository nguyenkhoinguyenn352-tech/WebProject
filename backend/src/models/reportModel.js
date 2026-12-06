import pool from '../database.js';

const baseQuery = `
    SELECT w.log_id, DATE_FORMAT(w.work_date, '%Y-%m-%d') AS work_date,
           w.hours, w.time_of_day, w.description,
           w.group_id, w.activity_name, ag.group_name, ag.group_code, ag.group_type,
           c.category_id, c.category_name, s.subcategory_name,
           si.title AS scheduled_item
    FROM work_logs w
    JOIN categories c ON w.category_id = c.category_id
    LEFT JOIN activity_groups ag ON w.group_id = ag.group_id AND ag.user_id = w.user_id
    LEFT JOIN subcategories s ON w.subcategory_id = s.subcategory_id
    LEFT JOIN scheduled_items si ON w.scheduled_item_id = si.item_id
        AND si.user_id = w.user_id
    WHERE w.user_id = ? AND w.deleted_flag = FALSE
`;

export const getMonthlyReport = async (year, month, userId) => {
    const [rows] = await pool.execute(`
        ${baseQuery}
        AND YEAR(w.work_date) = ? AND MONTH(w.work_date) = ?
        ORDER BY w.work_date ASC
    `, [userId, year, month]);
    return rows;
};

export const getDateRangeReport = async (fromDate, toDate, userId) => {
    const [rows] = await pool.execute(`
        ${baseQuery}
        AND w.work_date BETWEEN ? AND ?
        ORDER BY w.work_date ASC
    `, [userId, fromDate, toDate]);
    return rows;
};
