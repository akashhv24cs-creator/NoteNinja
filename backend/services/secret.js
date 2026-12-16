const { randomBytes } = require('node:crypto');

if (!process.env.JWT_SECRET && (process.env.NODE_ENV === 'production' || process.env.RENDER)) {
  throw new Error('Set JWT_SECRET before starting the production API');
}

// Local development sessions expire on restart without a configured key.
module.exports = process.env.JWT_SECRET || randomBytes(32);
