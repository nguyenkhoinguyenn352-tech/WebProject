import express from 'express';
import cors from 'cors';
import pool from './database.js';

import scheduledItemRoutes from './routes/scheduledItemRoutes.js';
import workLogRoutes from './routes/workLogRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import authRoutes from './routes/authRoutes.js';
import groupRoutes from './routes/groupRoutes.js';


const app = express();
const port = process.env.PORT || 3000;


// Middleware
const allowedOrigins = new Set([
    'https://webproject-frontend-app-2jtd.vercel.app',
    'https://webproject-frontend-app-2jtd-k2mn1gq8r-tctdat2007-lang.vercel.app',
    'https://webproject-frontend-app-2jtd-git-feature-5ll075-tctdat2007-lang.vercel.app',
    'http://localhost:63342',
    'http://127.0.0.1:63342'
]);


app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
            return callback(null, true);
        }

        return callback(null, false);
    }
}));

app.use(express.json());



// Routes
app.use('/api/scheduled-items', scheduledItemRoutes);
app.use('/api/worklogs', workLogRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);


// Test server
app.get('/', (req, res) => {
    res.json({
        message: 'Work Logger API is running'
    });
});


// Test database connection

// Test database connection (development only)
if (process.env.NODE_ENV !== 'production') {
    app.get('/api/test-db', async (req, res) => {
        try {
            const [rows] = await pool.execute(
                'SELECT 1 AS result'
            );

            res.json({
                message: 'Database connection successful',
                result: rows[0].result
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                error: 'Database connection failed'
            });
        }
    });
}


// Start server
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});