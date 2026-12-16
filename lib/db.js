'use strict';

const fs = require('fs');
const path = require('path');
const { seedDb } = require('./seed');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

let cache = null;

function persist() {
  const tmp = DB_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2), 'utf8');
  fs.renameSync(tmp, DB_PATH);
}

function ensure() {
  if (cache) return cache;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_PATH)) {
    try {
      cache = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    } catch (err) {
      console.error('[db] Fichier illisible, réinitialisation :', err.message);
      cache = seedDb();
      persist();
    }
  } else {
    cache = seedDb();
    persist();
  }
  return cache;
}

function get() {
  return ensure();
}

function save() {
  ensure();
  persist();
}

function reset() {
  cache = seedDb();
  persist();
}

module.exports = { get, save, reset, DB_PATH };
