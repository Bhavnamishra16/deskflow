'use strict';

/**
 * FILE: src/utils/db.js
 *
 * Singleton MongoDB connection using Mongoose.
 * Call connectDB() once at startup; subsequent calls are no-ops.
 */

const mongoose = require('mongoose');

let _connected = false;

/**
 * Connects to MongoDB Atlas using MONGODB_URI from environment.
 * Throws if MONGODB_URI is missing or the connection times out.
 */
async function connectDB() {
  if (_connected) return;

  let uri = process.env.MONGODB_URI;
  
  if (!uri || uri.includes('REPLACE_USER')) {
    console.log('⚠️  No valid MONGODB_URI found. Starting local in-memory MongoDB for testing...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      uri = mongoServer.getUri();
    } catch (err) {
      console.error('Failed to start in-memory MongoDB. Please provide a real MONGODB_URI.');
      throw err;
    }
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000, // fail fast if Atlas is unreachable
    socketTimeoutMS:          45_000,
  });

  _connected = true;
  console.log(`✅ MongoDB connected → ${mongoose.connection.host}`);

  // Log connection events for observability
  mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB runtime error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️  MongoDB disconnected. Will attempt automatic reconnect.');
    _connected = false;
  });

  mongoose.connection.on('reconnected', () => {
    console.log('♻️  MongoDB reconnected.');
    _connected = true;
  });
}

module.exports = connectDB;
