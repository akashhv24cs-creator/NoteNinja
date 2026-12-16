const db = require('../services/db');

exports.getNotes = async (req, res) => {
  const { search = '', category = '', tag = '' } = req.query;
  const notes = await db.rows(`SELECT * FROM notes WHERE "userId"=$1
    AND strpos(lower(concat_ws(' ',title,content,tags::text)),lower($2)) > 0
    AND ($3='' OR category=$3) AND ($4='' OR tags ? $4)
    ORDER BY "createdAt" DESC`, [req.user.id, search, category === 'All' ? '' : category, tag]);
  res.json({ success: true, count: notes.length, notes });
};

function reply(res, note) {
  if (!note) return res.status(404).json({ success: false, message: 'Note not found' });
  res.json({ success: true, note });
}

exports.getNote = async (req, res) => reply(res, await db.one(
  'SELECT * FROM notes WHERE _id=$1 AND "userId"=$2', [req.params.id, req.user.id]));

exports.deleteNote = async (req, res) => reply(res, await db.one(
  'DELETE FROM notes WHERE _id=$1 AND "userId"=$2 RETURNING _id', [req.params.id, req.user.id]));

async function save(req, res) {
  const { title, content, category, tags } = req.body || {};
  const editing = Boolean(req.params.id);
  if ([title, content].some(v => !(editing && v === undefined) && (typeof v !== 'string' || !v.trim()))) {
    return res.status(400).json({ success: false, message: 'Title and content are required' });
  }
  const values = [req.params.id || db.id(), req.user.id, title?.trim() ?? null, content ?? null,
    typeof category === 'string' && category.trim() || null,
    tags === undefined ? null : JSON.stringify(db.tags(tags))];
  const note = await db.one(editing
    ? `UPDATE notes SET title=coalesce($3,title), content=coalesce($4,content),
       category=coalesce($5,category), tags=coalesce($6::jsonb,tags)
       WHERE _id=$1 AND "userId"=$2 RETURNING *`
    : `INSERT INTO notes (_id,"userId",title,content,category,tags)
       VALUES ($1,$2,$3,$4,coalesce($5,'General'),coalesce($6::jsonb,'[]')) RETURNING *`, values);
  reply(res.status(editing ? 200 : 201), note);
}
exports.createNote = save;
exports.updateNote = save;
