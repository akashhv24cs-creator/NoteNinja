const express = require('express');
const router = express.Router();
const { getNotes, getNote, createNote, updateNote, deleteNote } = require('../controllers/noteController');
const auth = require('../middleware/auth');

router.use(auth); // Protect all note routes

router.route('/')
  .get(getNotes)
  .post(createNote);

router.route('/:id')
  .get(getNote)
  .put(updateNote)
  .delete(deleteNote);

router.param('id', (req, res, next, value) => {
  if (!/^[a-f0-9]{24}$/i.test(value)) {
    return res.status(400).json({ success: false, message: 'Invalid ID' });
  }
  next();
});

module.exports = router;
