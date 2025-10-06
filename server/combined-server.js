const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = 5000;
const EXPO_PORT = 8081;

// Get dynamic Replit URL - must match frontend logic
const getBaseUrl = () => {
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  }
  if (process.env.REPL_SLUG && process.env.REPL_OWNER) {
    return `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`;
  }
  return `http://localhost:${PORT}`;
};

const BASE_URL = getBaseUrl();
console.log('Server base URL:', BASE_URL);

// Build dynamic CORS allowlist
const getAllowedOrigins = () => {
  const origins = [
    BASE_URL,
    'http://localhost:5000',
    'http://localhost:8081',
    'http://0.0.0.0:5000'
  ];
  
  // Add Expo tunnel patterns
  if (process.env.REPL_SLUG && process.env.REPL_OWNER) {
    origins.push(`https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`);
  }
  
  return origins;
};

app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = getAllowedOrigins();
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin || allowedOrigins.includes(origin) || origin.includes('exp://')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(bodyParser.json());

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Expense Tracker</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
          }
          .container {
            text-align: center;
            max-width: 600px;
          }
          h1 { font-size: 2.5rem; margin-bottom: 1rem; }
          p { font-size: 1.1rem; line-height: 1.6; opacity: 0.95; }
          .qr-section {
            background: white;
            padding: 30px;
            border-radius: 12px;
            margin-top: 30px;
          }
          .qr-section h2 { color: #667eea; margin-top: 0; }
          .instructions {
            background: rgba(255,255,255,0.1);
            padding: 20px;
            border-radius: 8px;
            margin-top: 20px;
            text-align: left;
          }
          .instructions li { margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>📱 Expense Tracker Mobile App</h1>
          <p>This is a React Native mobile application for tracking expenses.</p>

          <div class="instructions">
            <h3>How to Access:</h3>
            <ul>
              <li><strong>Mobile (iOS/Android):</strong> Scan the QR code in the console logs with Expo Go app</li>
              <li><strong>Development:</strong> Check the Expo Metro workflow console for the tunnel URL and QR code</li>
              <li><strong>API Endpoint:</strong> Backend is running on this server (port 5000)</li>
            </ul>
          </div>

          <div class="qr-section">
            <h2>Quick Start</h2>
            <p style="color: #666;">
              1. Install <strong>Expo Go</strong> on your phone<br/>
              2. Check the console for the QR code<br/>
              3. Scan the code to load the app<br/>
              4. Start tracking expenses!
            </p>
          </div>
        </div>
      </body>
    </html>
  `);
});

app.use('/', createProxyMiddleware({
  target: `http://localhost:${EXPO_PORT}`,
  changeOrigin: true,
  ws: true,
  logLevel: 'silent',
}));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Combined server running on http://0.0.0.0:${PORT}`);
  console.log(`Proxying to Expo on http://localhost:${EXPO_PORT}`);
});
