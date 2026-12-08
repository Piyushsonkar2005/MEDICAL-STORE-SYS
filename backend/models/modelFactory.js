const mongoose = require('mongoose');
const env = require('../config/env');
const { LocalCollection } = require('../services/localStore');

let activeDbMode = env.DB_MODE === 'mongodb' ? 'mongodb' : 'local';

function setActiveDbMode(mode) {
  activeDbMode = mode;
}

function getActiveDbMode() {
  return activeDbMode;
}

function toMongooseSchemaDef(def) {
  const mapped = {};
  for (const [k, v] of Object.entries(def)) {
    if (Array.isArray(v)) {
      mapped[k] = v.map((item) =>
        item && item.ref
          ? { type: mongoose.Schema.Types.ObjectId, ref: item.ref }
          : item
      );
    } else if (v && typeof v === 'object' && v.type === 'ObjectId') {
      mapped[k] = { ...v, type: mongoose.Schema.Types.ObjectId };
    } else {
      mapped[k] = v;
    }
  }
  return mapped;
}

function createModel(name, schemaDef, options = {}) {
  const mongooseSchema = new mongoose.Schema(toMongooseSchemaDef(schemaDef), {
    timestamps: true,
    ...options.schemaOptions,
  });

  if (Array.isArray(options.indexes)) {
    for (const [fields, idxOpts] of options.indexes) {
      mongooseSchema.index(fields, idxOpts || {});
    }
  }

  const MongooseModel =
    mongoose.models[name] || mongoose.model(name, mongooseSchema);
  const localModel = new LocalCollection(name, schemaDef, options);

  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === '__mongooseSchema') return mongooseSchema;
        if (prop === '__localModel') return localModel;
        const target = activeDbMode === 'mongodb' ? MongooseModel : localModel;
        const val = target[prop];
        return typeof val === 'function' ? val.bind(target) : val;
      },
    }
  );
}

module.exports = {
  createModel,
  setActiveDbMode,
  getActiveDbMode,
};
