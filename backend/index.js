require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB, one } = require('./services/db');

const authRoutes = require('./routes/authRoutes');
const noteRoutes = require('./routes/noteRoutes');
const fileRoutes = require('./routes/fileRoutes');
const engineeringNoteRoutes = require('./routes/engineeringNoteRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Welcome route
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Welcome to NoteNinja Premium API' });
});

app.get("/health", async (req, res) => {
  await one("SELECT 1");
  res.json({ success: true });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/engineering-notes', engineeringNoteRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ success: false, message: 'Maximum file size is 50 MB' });
  }
  if (err.name === 'MulterError' || err.status === 400 || err.status === 413) {
    return res.status(err.status || 400).json({ success: false, message: 'Invalid or oversized request' });
  }
  console.error('Unhandled Error:', err.stack);
  res.status(500).json({ success: false, message: 'Server error' });
});

if (require.main === module) {
  const port = process.env.PORT || 5000;
  connectDB().then(() => {
    app.listen(port, () => console.log(`Server running on port ${port}`));
  }).catch(error => {
    console.error('PostgreSQL startup failed:', error.message);
    process.exit(1);
  });
}

module.exports = app;
