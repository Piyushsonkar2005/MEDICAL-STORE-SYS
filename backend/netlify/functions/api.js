const serverless = require('serverless-http');
const env = require('../../config/env');
const { connectDB } = require('../../config/db');
const { getActiveDbMode } = require('../../models/modelFactory');
const { seedDefaultsIfEmpty } = require('../../services/seedService');
const { createApp } = require('../../server');

const app = createApp();
const expressHandler = serverless(app);
let initialization;

function normalizeEvent(event, context) {
  const functionPrefix = '/.netlify/functions/api';
  let requestPath = event.path || '/';
  if (requestPath === functionPrefix || requestPath.startsWith(`${functionPrefix}/`)) {
    requestPath = requestPath.slice(functionPrefix.length) || '/';
  }
  if (!requestPath.startsWith('/api/')) {
    requestPath = `/api${requestPath.startsWith('/') ? requestPath : `/${requestPath}`}`;
  }

  const requestContext = event.requestContext || {};
  return {
    ...event,
    path: requestPath,
    requestContext: {
      ...requestContext,
      identity: {
        ...requestContext.identity,
        sourceIp: requestContext.identity?.sourceIp || event.headers?.['x-nf-client-connection-ip'] || '127.0.0.1',
      },
      requestId: requestContext.requestId || context.awsRequestId || context.requestId,
    },
  };
}

async function initialize() {
  if (env.DB_MODE !== 'mongodb') {
    throw new Error('Set DB_MODE=mongodb in Netlify environment variables.');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set JWT_SECRET to a random value of at least 32 characters.');
  }
  if (!process.env.ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_PASSWORD in Netlify environment variables.');
  }

  await connectDB();
  if (getActiveDbMode() !== 'mongodb') {
    throw new Error('The Netlify API requires a reachable MongoDB database.');
  }
  await seedDefaultsIfEmpty();
}

exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  if (!initialization) {
    initialization = initialize().catch((error) => {
      initialization = null;
      throw error;
    });
  }
  await initialization;
  return expressHandler(normalizeEvent(event, context), context);
};

exports.normalizeEvent = normalizeEvent;