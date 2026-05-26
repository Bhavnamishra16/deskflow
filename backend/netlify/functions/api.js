const serverless = require('serverless-http');
const app = require('../../src/app');
const connectDB = require('../../src/utils/db');

// Add a middleware to ensure database connection is established
// before handling any request, as Netlify Functions are stateless.
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('Failed to connect to DB in function:', err);
    res.status(500).json({ success: false, message: 'Database connection failed' });
  }
});

module.exports.handler = serverless(app);
