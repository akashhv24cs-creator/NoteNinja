const db = require('../services/db');
const files = require('./fileController');

exports.uploadEngineeringNote = async (req, res) => {
  const { title, branch, semester, subject, moduleNumber, tags, description } = req.body || {};
  if (req.file?.mimetype !== 'application/pdf' || req.file.buffer.toString('ascii', 0, 5) !== '%PDF-') {
    return res.status(400).json({ success: false, message: 'Upload a valid PDF' });
  }
  if (![title, branch, subject].every(v => typeof v === 'string' && v.trim()) ||
      !/^[1-8]$/.test(semester) || (moduleNumber && !/^(10|[1-9])$/.test(moduleNumber))) {
    return res.status(400).json({ success: false, message: 'Check the required fields, semester and module' });
  }
  return files.uploadShared(req, res, { title: title.trim(), branch: branch.trim(), subject: subject.trim(),
    semester: Number(semester), moduleNumber: moduleNumber ? Number(moduleNumber) : null,
    tags: db.tags(tags), description: String(description || '') });
};

exports.getEngineeringNotes = async (req, res) => {
  const { branch = '', semester = '', subject = '', q = '', sort } = req.query;
  const order = sort === 'downloads' ? 'f.downloads DESC,' : '';
  const rows = await db.rows(`SELECT ${files.columns},u.username FROM files f
    JOIN users u ON u._id=f."userId" WHERE f.shared
    AND ($1='' OR lower(metadata->>'branch')=lower($1))
    AND ($2='' OR metadata->>'semester'=$2)
    AND strpos(lower(metadata->>'subject'),lower($3))>0
    AND strpos(lower(concat_ws(' ',metadata->>'title',metadata->>'subject',
      metadata->>'tags',metadata->>'branch')),lower($4))>0
    ORDER BY ${order} f."uploadDate" DESC`, [branch, semester, subject, q]);
  res.json({ success: true, notes: rows.map(files.present), count: rows.length });
};

exports.getEngineeringNote = async (req, res) => {
  const row = await db.one(`UPDATE files f SET views=views+1 FROM users u
    WHERE f._id=$1 AND f.shared AND u._id=f."userId" RETURNING ${files.columns},u.username`, [req.params.id]);
  if (!row) return res.status(404).json({ success: false, message: 'Note not found' });
  res.json({ success: true, note: files.present(row) });
};

exports.downloadEngineeringNote = files.downloadShared;
exports.deleteEngineeringNote = async (req, res) => {
  const row = await db.one('DELETE FROM files WHERE _id=$1 AND shared AND "userId"=$2 RETURNING _id',
    [req.params.id, req.user.id]);
  if (!row) return res.status(403).json({ success: false, message: 'Cannot delete this note' });
  res.json({ success: true });
};
