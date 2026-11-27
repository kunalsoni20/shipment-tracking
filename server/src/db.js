// Database connection.
// - If MONGODB_URI is set (for example MongoDB Atlas), we connect to that server.
// - Otherwise we start a local MongoDB ourselves with the "mongodb-memory-server" package,
//   so the project runs on any computer without installing MongoDB.
//   Normal runs keep the data in server/data. Tests (MONGO_IN_MEMORY=1) keep it only in memory.
import mongoose from 'mongoose';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { User } from './models/User.js';
import { Shipment } from './models/Shipment.js';

// Where the local MongoDB keeps its files: server/data, unless MONGO_DATA_DIR says otherwise.
const DATA_DIR = process.env.MONGO_DATA_DIR
  || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');

let localMongo = null; // the local MongoDB process, when we started one

async function startLocalMongo() {
  // Keep the downloaded MongoDB program in the user's home folder (~/.cache/mongodb-binaries).
  // It is then downloaded only once, and the path stays short (Windows cannot start a program
  // whose full path is longer than 260 characters).
  if (!process.env.MONGOMS_DOWNLOAD_DIR) {
    process.env.MONGOMS_DOWNLOAD_DIR = path.join(os.homedir(), '.cache', 'mongodb-binaries');
  }

  // Imported only when needed, so production (Atlas) never loads this package.
  const { MongoMemoryServer } = await import('mongodb-memory-server');

  if (process.env.MONGO_IN_MEMORY === '1') {
    localMongo = await MongoMemoryServer.create(); // temporary, deleted on stop
  } else {
    if (process.platform === 'win32' && DATA_DIR.length > 200) {
      console.warn('Warning: the project folder path is very long. If MongoDB fails to start, move the '
        + 'project to a shorter path (for example C:\\projects) or set MONGO_DATA_DIR in server/.env.');
    }
    fs.mkdirSync(DATA_DIR, { recursive: true });
    localMongo = await MongoMemoryServer.create({
      instance: { dbPath: DATA_DIR, storageEngine: 'wiredTiger' }, // data survives restarts
    });
  }
  return localMongo.getUri('shipment_tracking');
}

export async function connectDb() {
  let uri = process.env.MONGODB_URI;
  // On a host, falling back to a local MongoDB would try to download one and lose all data on
  // restart. Stop with a clear message instead. (MONGO_IN_MEMORY is only used by the tests.)
  if (!uri && process.env.NODE_ENV === 'production' && process.env.MONGO_IN_MEMORY !== '1') {
    throw new Error('MONGODB_URI must be set in production. Create a free MongoDB Atlas database and set its connection string.');
  }
  if (!uri) {
    console.log('MONGODB_URI is not set, starting a local MongoDB (the first run downloads it, please wait)...');
    uri = await startLocalMongo();
  }
  await mongoose.connect(uri);
  // Make sure the unique indexes (email, trackingId) exist before any request arrives.
  await Promise.all([User.init(), Shipment.init()]);
}

export async function closeDb() {
  await mongoose.disconnect();
  if (localMongo) {
    // doCleanup: false keeps the files in server/data. In-memory test data is always removed.
    await localMongo.stop({ doCleanup: process.env.MONGO_IN_MEMORY === '1' });
    localMongo = null;
  }
}
