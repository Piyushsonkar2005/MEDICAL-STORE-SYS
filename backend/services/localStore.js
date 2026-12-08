const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const env = require('../config/env');

if (!fs.existsSync(env.DATA_DIR)) {
  fs.mkdirSync(env.DATA_DIR, { recursive: true });
}

const collectionsRegistry = new Map();
const locks = new Map();

function generateObjectId() {
  return crypto.randomBytes(12).toString('hex');
}

async function withLock(lockName, fn) {
  const previous = locks.get(lockName) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  locks.set(lockName, previous.then(() => current));
  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (locks.get(lockName) === current) {
      locks.delete(lockName);
    }
  }
}

function getByPath(obj, dotPath) {
  if (!obj || !dotPath) return undefined;
  const parts = dotPath.split('.');
  let cur = obj;
  for (const part of parts) {
    if (cur == null) return undefined;
    cur = cur[part];
  }
  return cur;
}

function setByPath(obj, dotPath, value) {
  const parts = dotPath.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (cur[parts[i]] == null || typeof cur[parts[i]] !== 'object') {
      cur[parts[i]] = {};
    }
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function normalizeComparable(val) {
  if (val instanceof Date) return val.getTime();
  if (val && typeof val === 'object' && val._id) return String(val._id);
  return val;
}

function matchesCondition(docValue, cond) {
  if (cond === null || typeof cond !== 'object' || cond instanceof Date || cond instanceof RegExp) {
    if (cond instanceof RegExp) {
      if (Array.isArray(docValue)) return docValue.some((v) => cond.test(String(v)));
      return docValue != null && cond.test(String(docValue));
    }
    if (Array.isArray(docValue)) {
      return docValue.some((v) => normalizeComparable(v) === normalizeComparable(cond));
    }
    return normalizeComparable(docValue) === normalizeComparable(cond);
  }

  const keys = Object.keys(cond);
  const hasOperator = keys.some((k) => k.startsWith('$'));
  if (!hasOperator) {
    return JSON.stringify(docValue) === JSON.stringify(cond);
  }

  for (const op of keys) {
    const target = cond[op];
    switch (op) {
      case '$eq':
        if (normalizeComparable(docValue) !== normalizeComparable(target)) return false;
        break;
      case '$ne':
        if (normalizeComparable(docValue) === normalizeComparable(target)) return false;
        break;
      case '$in': {
        const list = Array.isArray(target) ? target.map(normalizeComparable) : [];
        if (Array.isArray(docValue)) {
          if (!docValue.some((v) => list.includes(normalizeComparable(v)))) return false;
        } else if (!list.includes(normalizeComparable(docValue))) {
          return false;
        }
        break;
      }
      case '$nin': {
        const list = Array.isArray(target) ? target.map(normalizeComparable) : [];
        if (Array.isArray(docValue)) {
          if (docValue.some((v) => list.includes(normalizeComparable(v)))) return false;
        } else if (list.includes(normalizeComparable(docValue))) {
          return false;
        }
        break;
      }
      case '$gt':
        if (docValue == null || normalizeComparable(docValue) <= normalizeComparable(target)) return false;
        break;
      case '$gte':
        if (docValue == null || normalizeComparable(docValue) < normalizeComparable(target)) return false;
        break;
      case '$lt':
        if (docValue == null || normalizeComparable(docValue) >= normalizeComparable(target)) return false;
        break;
      case '$lte':
        if (docValue == null || normalizeComparable(docValue) > normalizeComparable(target)) return false;
        break;
      case '$exists':
        if (Boolean(docValue !== undefined) !== Boolean(target)) return false;
        break;
      case '$regex': {
        const flags = cond.$options || '';
        const regex = target instanceof RegExp ? target : new RegExp(target, flags);
        if (Array.isArray(docValue)) {
          if (!docValue.some((v) => regex.test(String(v)))) return false;
        } else if (docValue == null || !regex.test(String(docValue))) {
          return false;
        }
        break;
      }
      case '$options':
        break;
      default:
        break;
    }
  }
  return true;
}

function matchesFilter(doc, filter = {}) {
  if (!filter || Object.keys(filter).length === 0) return true;
  for (const [key, val] of Object.entries(filter)) {
    if (key === '$or') {
      if (!Array.isArray(val) || !val.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    if (key === '$and') {
      if (!Array.isArray(val) || !val.every((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    if (key === '$nor') {
      if (!Array.isArray(val) || val.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    const docVal = getByPath(doc, key);
    if (!matchesCondition(docVal, val)) return false;
  }
  return true;
}

function applySelect(doc, selectStr) {
  if (!selectStr || !doc) return doc;
  const tokens = String(selectStr).trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return doc;
  const excludeMode = tokens.every((t) => t.startsWith('-'));
  const clone = structuredClone(doc);
  if (excludeMode) {
    for (const t of tokens) {
      delete clone[t.slice(1)];
    }
    return clone;
  }
  const result = { _id: clone._id };
  for (const t of tokens) {
    const field = t.replace(/^\+/, '');
    if (clone[field] !== undefined) result[field] = clone[field];
  }
  return result;
}

function applyUpdate(doc, update) {
  const next = structuredClone(doc);
  const hasOperators = Object.keys(update).some((k) => k.startsWith('$'));
  if (!hasOperators) {
    for (const [k, v] of Object.entries(update)) {
      if (k === '_id') continue;
      setByPath(next, k, v);
    }
  } else {
    if (update.$set) {
      for (const [k, v] of Object.entries(update.$set)) {
        if (k === '_id') continue;
        setByPath(next, k, v);
      }
    }
    if (update.$unset) {
      for (const k of Object.keys(update.$unset)) {
        delete next[k];
      }
    }
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        const cur = Number(getByPath(next, k) || 0);
        setByPath(next, k, cur + Number(v));
      }
    }
    if (update.$push) {
      for (const [k, v] of Object.entries(update.$push)) {
        const cur = getByPath(next, k);
        const arr = Array.isArray(cur) ? cur : [];
        if (v && typeof v === 'object' && Array.isArray(v.$each)) {
          arr.push(...v.$each);
        } else {
          arr.push(v);
        }
        setByPath(next, k, arr);
      }
    }
    if (update.$pull) {
      for (const [k, v] of Object.entries(update.$pull)) {
        const cur = getByPath(next, k);
        if (Array.isArray(cur)) {
          setByPath(
            next,
            k,
            cur.filter((item) => !matchesFilter(typeof item === 'object' ? item : { value: item }, typeof v === 'object' ? v : { value: v }))
          );
        }
      }
    }
  }
  next.updatedAt = new Date().toISOString();
  return next;
}

class LocalQuery {
  constructor(executor, isSingle = false) {
    this._executor = executor;
    this._isSingle = isSingle;
    this._sort = null;
    this._skip = 0;
    this._limit = null;
    this._select = null;
    this._populates = [];
  }

  sort(sortObj) {
    this._sort = sortObj;
    return this;
  }

  skip(n) {
    this._skip = Number(n) || 0;
    return this;
  }

  limit(n) {
    this._limit = Number(n);
    return this;
  }

  select(sel) {
    this._select = sel;
    return this;
  }

  populate(pathArg, selectArg) {
    if (typeof pathArg === 'string') {
      this._populates.push({ path: pathArg, select: selectArg });
    } else if (Array.isArray(pathArg)) {
      for (const p of pathArg) this.populate(p);
    } else if (pathArg && typeof pathArg === 'object') {
      this._populates.push(pathArg);
    }
    return this;
  }

  lean() {
    return this;
  }

  async exec() {
    return this._executor(this);
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

class LocalCollection {
  constructor(name, schemaDef = {}, options = {}) {
    this.name = name;
    this.schemaDef = schemaDef;
    this.options = options;
    this.filePath = path.join(env.DATA_DIR, `${name.toLowerCase()}.json`);
    this._cache = null;
    collectionsRegistry.set(name, this);
    if (!fs.existsSync(this.filePath)) {
      this._writeAll([]);
    }
  }

  _readAll() {
    if (this._cache) return this._cache;
    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      this._cache = JSON.parse(raw || '[]');
    } catch {
      this._cache = [];
    }
    return this._cache;
  }

  _writeAll(docs) {
    this._cache = docs;
    const tmpPath = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(docs, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  _applyDefaultsAndValidate(input, isNew = true, existingDocs = null, ignoreId = null) {
    const doc = structuredClone(input || {});
    if (isNew && !doc._id) doc._id = generateObjectId();
    const now = new Date().toISOString();
    if (isNew && !doc.createdAt) doc.createdAt = now;
    doc.updatedAt = now;

    for (const [field, def] of Object.entries(this.schemaDef)) {
      if (!def || typeof def !== 'object') continue;
      if (doc[field] === undefined && def.default !== undefined) {
        doc[field] = typeof def.default === 'function' ? def.default() : structuredClone(def.default);
      }
      if (def.trim && typeof doc[field] === 'string') {
        doc[field] = doc[field].trim();
      }
      if (def.lowercase && typeof doc[field] === 'string') {
        doc[field] = doc[field].toLowerCase();
      }
      if (def.required && (doc[field] === undefined || doc[field] === null || doc[field] === '')) {
        const err = new Error(`Validation failed: "${field}" is required in ${this.name}`);
        err.statusCode = 400;
        throw err;
      }
      if (def.enum && doc[field] !== undefined && doc[field] !== null) {
        const allowed = Array.isArray(def.enum) ? def.enum : def.enum.values || [];
        if (allowed.length && !allowed.includes(doc[field])) {
          const err = new Error(`Validation failed: "${field}" must be one of [${allowed.join(', ')}]`);
          err.statusCode = 400;
          throw err;
        }
      }
      if (def.min !== undefined && typeof doc[field] === 'number' && doc[field] < def.min) {
        const err = new Error(`Validation failed: "${field}" must be >= ${def.min}`);
        err.statusCode = 400;
        throw err;
      }
      if (def.unique && doc[field] !== undefined && doc[field] !== null && doc[field] !== '') {
        const docs = existingDocs || this._readAll();
        const conflict = docs.find(
          (d) => d._id !== ignoreId && normalizeComparable(d[field]) === normalizeComparable(doc[field])
        );
        if (conflict) {
          const err = new Error(`${this.name} with this ${field} already exists`);
          err.statusCode = 409;
          throw err;
        }
      }
    }
    return doc;
  }

  _resolvePopulate(docs, populates) {
    if (!populates || populates.length === 0) return docs;
    return docs.map((doc) => {
      const copy = structuredClone(doc);
      for (const pop of populates) {
        const fieldDef = this.schemaDef[pop.path];
        const refModelName =
          pop.model ||
          (fieldDef && (fieldDef.ref || (Array.isArray(fieldDef) && fieldDef[0] && fieldDef[0].ref)));
        if (!refModelName) continue;
        const targetCol = collectionsRegistry.get(refModelName);
        if (!targetCol) continue;
        const targetDocs = targetCol._readAll();
        const val = copy[pop.path];
        if (Array.isArray(val)) {
          copy[pop.path] = val.map((id) => {
            const found = targetDocs.find((d) => String(d._id) === String(id));
            return found ? applySelect(found, pop.select) : id;
          });
        } else if (val != null) {
          const found = targetDocs.find((d) => String(d._id) === String(val));
          if (found) copy[pop.path] = applySelect(found, pop.select);
        }
      }
      return copy;
    });
  }

  _wrapDocument(doc) {
    if (!doc) return null;
    const collection = this;
    const wrapped = structuredClone(doc);
    Object.defineProperty(wrapped, 'save', {
      enumerable: false,
      value: async function save() {
        return collection.findByIdAndUpdate(this._id, this, { new: true });
      },
    });
    Object.defineProperty(wrapped, 'toObject', {
      enumerable: false,
      value: function toObject() {
        return structuredClone(this);
      },
    });
    return wrapped;
  }

  find(filter = {}) {
    return new LocalQuery(async (q) => {
      let docs = this._readAll().filter((d) => matchesFilter(d, filter));
      if (q._sort) {
        const entries =
          typeof q._sort === 'string'
            ? q._sort
                .trim()
                .split(/\s+/)
                .map((s) => (s.startsWith('-') ? [s.slice(1), -1] : [s, 1]))
            : Object.entries(q._sort);
        docs.sort((a, b) => {
          for (const [field, dir] of entries) {
            const av = getByPath(a, field);
            const bv = getByPath(b, field);
            if (av === bv) continue;
            if (av == null) return 1;
            if (bv == null) return -1;
            const order = av > bv ? 1 : -1;
            return dir === -1 || dir === 'desc' ? -order : order;
          }
          return 0;
        });
      }
      if (q._skip > 0) docs = docs.slice(q._skip);
      if (q._limit != null && q._limit > 0) docs = docs.slice(0, q._limit);
      docs = this._resolvePopulate(docs, q._populates);
      if (q._select) docs = docs.map((d) => applySelect(d, q._select));
      return docs.map((d) => this._wrapDocument(d));
    });
  }

  findOne(filter = {}) {
    return new LocalQuery(async (q) => {
      const found = this._readAll().find((d) => matchesFilter(d, filter));
      if (!found) return null;
      let [res] = this._resolvePopulate([found], q._populates);
      if (q._select) res = applySelect(res, q._select);
      return this._wrapDocument(res);
    }, true);
  }

  findById(id) {
    return this.findOne({ _id: String(id) });
  }

  async create(input) {
    if (Array.isArray(input)) {
      return this.insertMany(input);
    }
    return withLock(`col:${this.name}`, async () => {
      const docs = this._readAll();
      const doc = this._applyDefaultsAndValidate(input, true, docs);
      docs.push(doc);
      this._writeAll(docs);
      return this._wrapDocument(doc);
    });
  }

  async insertMany(items) {
    return withLock(`col:${this.name}`, async () => {
      const docs = this._readAll();
      const created = [];
      for (const item of items) {
        const doc = this._applyDefaultsAndValidate(item, true, docs);
        docs.push(doc);
        created.push(doc);
      }
      this._writeAll(docs);
      return created.map((d) => this._wrapDocument(d));
    });
  }

  async findByIdAndUpdate(id, update, options = {}) {
    return this.findOneAndUpdate({ _id: String(id) }, update, options);
  }

  async findOneAndUpdate(filter, update, options = {}) {
    return withLock(`col:${this.name}`, async () => {
      const docs = this._readAll();
      const idx = docs.findIndex((d) => matchesFilter(d, filter));
      if (idx === -1) {
        if (options.upsert) {
          const base = { ...filter };
          const merged = applyUpdate(base, update);
          const created = this._applyDefaultsAndValidate(merged, true, docs);
          docs.push(created);
          this._writeAll(docs);
          return this._wrapDocument(created);
        }
        return null;
      }
      const before = docs[idx];
      const merged = applyUpdate(before, update);
      const validated = this._applyDefaultsAndValidate(merged, false, docs, before._id);
      docs[idx] = validated;
      this._writeAll(docs);
      return this._wrapDocument(options.new === false ? before : validated);
    });
  }

  async updateMany(filter, update) {
    return withLock(`col:${this.name}`, async () => {
      const docs = this._readAll();
      let modifiedCount = 0;
      for (let i = 0; i < docs.length; i++) {
        if (matchesFilter(docs[i], filter)) {
          docs[i] = applyUpdate(docs[i], update);
          modifiedCount++;
        }
      }
      if (modifiedCount > 0) this._writeAll(docs);
      return { modifiedCount };
    });
  }

  async findByIdAndDelete(id) {
    return withLock(`col:${this.name}`, async () => {
      const docs = this._readAll();
      const idx = docs.findIndex((d) => String(d._id) === String(id));
      if (idx === -1) return null;
      const [removed] = docs.splice(idx, 1);
      this._writeAll(docs);
      return this._wrapDocument(removed);
    });
  }

  async deleteOne(filter) {
    return withLock(`col:${this.name}`, async () => {
      const docs = this._readAll();
      const idx = docs.findIndex((d) => matchesFilter(d, filter));
      if (idx === -1) return { deletedCount: 0 };
      docs.splice(idx, 1);
      this._writeAll(docs);
      return { deletedCount: 1 };
    });
  }

  async deleteMany(filter = {}) {
    return withLock(`col:${this.name}`, async () => {
      const docs = this._readAll();
      const remaining = docs.filter((d) => !matchesFilter(d, filter));
      const deletedCount = docs.length - remaining.length;
      if (deletedCount > 0) this._writeAll(remaining);
      return { deletedCount };
    });
  }

  async countDocuments(filter = {}) {
    return this._readAll().filter((d) => matchesFilter(d, filter)).length;
  }
}

module.exports = {
  LocalCollection,
  withLock,
  generateObjectId,
  collectionsRegistry,
};
