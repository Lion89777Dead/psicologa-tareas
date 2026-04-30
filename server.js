const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.json());

// Setting up SQLite database
const db = new sqlite3.Database(':memory:', (err) => {
    if (err) {
        console.error('Error opening database ' + err.message);
    }
});

db.serialize(() => {
    db.run(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, password TEXT)`);
    db.run(`CREATE TABLE tasks (id INTEGER PRIMARY KEY, userId INTEGER, task TEXT, completed BOOLEAN)`);
    db.run(`CREATE TABLE history (id INTEGER PRIMARY KEY, userId INTEGER, action TEXT, timestamp DATETIME)`);
});

// API Endpoints
// Login
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ? AND password = ?`, [username, password], (err, row) => {
        if (err) {
            res.status(500).send('Internal Server Error');
            return;
        }
        if (row) {
            res.status(200).json({ message: 'Login successful', user: row });
        } else {
            res.status(401).json({ message: 'Invalid credentials' });
        }
    });
});

// Tasks Management
app.post('/tasks', (req, res) => {
    const { userId, task } = req.body;
    db.run(`INSERT INTO tasks (userId, task, completed) VALUES (?, ?, ?)`, [userId, task, false], function(err) {
        if (err) {
            res.status(500).send('Internal Server Error');
            return;
        }
        res.status(201).json({ id: this.lastID, task });
    });
});

app.get('/tasks/:userId', (req, res) => {
    const { userId } = req.params;
    db.all(`SELECT * FROM tasks WHERE userId = ?`, [userId], (err, rows) => {
        if (err) {
            res.status(500).send('Internal Server Error');
            return;
        }
        res.status(200).json(rows);
    });
});

// History
app.get('/history/:userId', (req, res) => {
    const { userId } = req.params;
    db.all(`SELECT * FROM history WHERE userId = ? ORDER BY timestamp DESC`, [userId], (err, rows) => {
        if (err) {
            res.status(500).send('Internal Server Error');
            return;
        }
        res.status(200).json(rows);
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});