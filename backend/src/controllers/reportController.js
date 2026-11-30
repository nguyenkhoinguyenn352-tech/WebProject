import { getMonthlyReport, getDateRangeReport } from '../models/reportModel.js';

function summarize(rows, period) {
    const totals = {};
    let totalHours = 0;

    for (const log of rows) {
        const hours = Number(log.hours);
        totalHours += hours;
        totals[log.category_name] = (totals[log.category_name] || 0) + hours;
    }

    const hoursByCategory = Object.entries(totals).map(([category_name, hours]) => ({
        category_name, hours
    }));
    return { ...period, total_hours: totalHours, hours_by_category: hoursByCategory, work_logs: rows };
}

export const getReportByMonth = async (req, res) => {
    const year = Number(req.query.year);
    const month = Number(req.query.month);
    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
        return res.status(400).json({ error: 'Valid year and month are required' });
    }
    const rows = await getMonthlyReport(year, month, req.user.user_id);
    res.json(summarize(rows, { year, month }));
};

export const getReportByDateRange = async (req, res) => {
    const from = req.query.from;
    const to = req.query.to;
    if (!from || !to) {
        return res.status(400).json({ error: 'From date and to date are required' });
    }
    if (from > to) {
        return res.status(400).json({ error: 'From date cannot be after to date' });
    }
    const rows = await getDateRangeReport(from, to, req.user.user_id);
    res.json(summarize(rows, { from_date: from, to_date: to }));
};
