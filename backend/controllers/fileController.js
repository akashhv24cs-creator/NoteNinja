const db = require('../services/db');

const columns = 'f._id,f."fileId",f."userId",f.metadata,f."uploadDate",f.views,f.downloads';
function present({ metadata, username, ...row }) {
  if (username) row.userId = { _id: row.userId, username };
  return { ...metadata, ...row };
}

async function store(req, res, details) {
  const file = req.file;
  if (!file) return res.status(400).json({ success: false, message: 'Select a file' });
  const metadata = { filename: file.originalname, originalName: file.originalname,
    fileType: file.mimetype, fileSize: file.size, ...details };
  const row = await db.one(`INSERT INTO files AS f (_id,"fileId","userId",metadata,shared,body)
    VALUES ($1,$2,$3,$4,$5,$6) RETURNING ${columns}`,
    [db.id(), db.id(), req.user.id, JSON.stringify(metadata), Boolean(details), file.buffer]);
  res.status(201).json({ success: true, file: present(row) });
}

exports.uploadFile = (req, res) => store(req, res);
exports.uploadShared = store;
exports.columns = columns;
exports.present = present;

exports.getFiles = async (req, res) => {
  const rows = await db.rows(`SELECT ${columns} FROM files f WHERE f."userId"=$1
    AND strpos(lower(metadata->>'originalName'),lower($2))>0 ORDER BY f."uploadDate" DESC`,
    [req.user.id, req.query.search || '']);
  const files = rows.map(present);
  res.json({ success: true, count: files.length, files,
    totalStorageBytes: files.reduce((sum, f) => sum + f.fileSize, 0) });
};

function download(res, row) {
  if (!row) return res.status(404).json({ success: false, message: 'File not found' });
  res.attachment(row.metadata.originalName).type('application/octet-stream').send(Buffer.from(row.body));
}

exports.downloadFile = async (req, res) => download(res, await db.one(
  'SELECT metadata,body FROM files WHERE "fileId"=$1 AND "userId"=$2', [req.params.fileId, req.user.id]));

exports.downloadShared = async (req, res) => download(res, await db.one(
  'UPDATE files SET downloads=downloads+1 WHERE _id=$1 AND shared RETURNING metadata,body', [req.params.id]));

exports.deleteFile = async (req, res) => {
  const row = await db.one('DELETE FROM files WHERE "fileId"=$1 AND "userId"=$2 RETURNING _id',
    [req.params.fileId, req.user.id]);
  if (!row) return res.status(404).json({ success: false, message: 'File not found' });
  res.json({ success: true });
};
