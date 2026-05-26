'use strict';

/**
 * FILE: src/server.js
 *
 * Entry point for the DeskFlow backend.
 *
 * Steps:
 *   1. Load environment variables from .env (dotenv)
 *   2. Connect to MongoDB Atlas
 *   3. Start Express on PORT
 *
 * If any step fails, the process exits with code 1 (Render / PM2 will restart it).
 */

require('dotenv').config(); // must be first — loads MONGODB_URI, PORT, etc.

const app       = require('./app');
const connectDB = require('./utils/db');

const PORT = process.env.PORT || 5000;

(async function startServer() {
  try {
    // Step 1: connect to MongoDB
    await connectDB();

    // Step 2: start Express server
    const server = app.listen(PORT, () => {
      console.log(`🚀 DeskFlow API → http://localhost:${PORT}`);
      console.log(`   Environment : ${process.env.NODE_ENV || 'development'}`);
      console.log(`   CORS origins: ${process.env.CLIENT_ORIGIN || 'http://localhost:5173'}`);
    });

    // Graceful shutdown on SIGTERM (sent by Render / Docker on deploy)
    process.on('SIGTERM', () => {
      console.log('⏹  SIGTERM received — shutting down gracefully');
      server.close(() => {
        console.log('   HTTP server closed');
        process.exit(0);
      });
    });

  } catch (err) {
    console.error('💥 Failed to start server:', err.message);
    process.exit(1);
  }
})();
