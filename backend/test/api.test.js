const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const app = require('../index');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');

test('accounts, personal notes, private files and shared PDFs', async t => {
  // Explicit loopback connection and a unique disposable database, independent of .env.
  const database = 'noteninja_test_' + randomUUID();
  await mongoose.connect('mongodb://127.0.0.1:27017/' + database, { serverSelectionTimeoutMS: 4000 });
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await once(server, 'listening');
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  async function request(method, path, status, token, body) {
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path,
      { method, headers, body });
    assert.equal(response.status, status, method + ' ' + path + ': ' + response.status);
    return response.headers.get('content-type').includes('json') ? response.json() : response.text();
  }
  const account = { username: 'first', email: 'first+notes@example.travel', password: 'sample123' };
  await request('POST', '/auth/signup', 400, null, { ...account, password: 'abc' });
  const { token } = await request('POST', '/auth/signup', 201, null, account);
  const second = await request('POST', '/auth/signup', 201, null,
    { ...account, username: 'second', email: 'second@example.org' });
  await request('POST', '/auth/login', 200, null, { ...account, email: account.email.toUpperCase() });
  await request('GET', '/notes', 401);
  const { note } = await request('POST', '/notes', 201, token, { title: 'Draft', content: 'Study', tags: 'C++[' });
  await request('PUT', '/notes/' + note._id, 200, token, { title: 'Edited' });
  const found = await request('GET', '/notes?search=C%2B%2B%5B', 200, token);
  assert.equal(found.notes[0].title, 'Edited');
  await request('DELETE', '/notes/' + note._id, 404, second.token);
  await request('DELETE', '/notes/' + note._id, 200, token);
  const form = new FormData();
  const contents = '%PDF-1.4\n%%EOF';
  form.append('file', new Blob([contents], { type: 'application/pdf' }), 'course.pdf');
  const { file } = await request('POST', '/files/upload', 201, token, form);
  assert.equal(await request('GET', '/files/download/' + file.fileId, 200, token), contents);
  await request('GET', '/engineering-notes/' + file._id, 404, second.token);
  await request('GET', '/engineering-notes/download/' + file._id, 404, second.token);
  await request('DELETE', '/files/' + file.fileId, 200, token);
  await request('POST', '/engineering-notes/upload', 400, token, form);
  for (const [key, value] of Object.entries({ title: 'Physics', semester: '2', branch: 'CSE', subject: 'Physics' })) {
    form.append(key, value);
  }
  const shared = await request('POST', '/engineering-notes/upload', 201, token, form);
  const path = '/engineering-notes/' + shared.file._id;
  const results = await request('GET', '/engineering-notes?q=Physics', 200, second.token);
  assert.equal(results.notes[0].userId.username, account.username);
  assert.equal((await request('GET', path, 200, second.token)).note.views, 1);
  assert.equal(await request('GET', '/engineering-notes/download/' + shared.file._id, 200, second.token), contents);
  await request('DELETE', path, 403, second.token);
  await request('DELETE', path, 200, token);
});
