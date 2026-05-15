// ============================================
// DATABASE JSON - DUNG CHUNG CHO BACKEND
// ============================================
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data/db.json');
const DEFAULT_DATA = {
  spaces: [],
  bookings: [],
  users: []
};

function ensureDBFile() {
  const dataDir = path.dirname(DB_PATH);

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!fs.existsSync(DB_PATH)) {
    writeDB(DEFAULT_DATA);
  }
}

function normalizeDB(data) {
  return {
    ...DEFAULT_DATA,
    ...data,
    spaces: Array.isArray(data.spaces) ? data.spaces : [],
    bookings: Array.isArray(data.bookings) ? data.bookings : [],
    users: Array.isArray(data.users) ? data.users : []
  };
}

function readDB() {
  ensureDBFile();
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  return normalizeDB(JSON.parse(raw || '{}'));
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(normalizeDB(data), null, 2));
}

function getCollection(collectionName) {
  const db = readDB();
  return db[collectionName] || [];
}

function saveCollection(collectionName, items) {
  const db = readDB();
  db[collectionName] = items;
  writeDB(db);
  return db[collectionName];
}

module.exports = {
  DB_PATH,
  readDB,
  writeDB,
  getCollection,
  saveCollection
};
