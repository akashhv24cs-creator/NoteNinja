// Search fields contain plain text, including punctuation such as C++.
module.exports = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
