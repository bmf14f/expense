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

// Landing page removed - proxy directly to React Native app

app.use('/', createProxyMiddleware({
  target: `http://localhost:${EXPO_PORT}`,
  changeOrigin: true,
  ws: true,
  logLevel: 'silent',
  onProxyReq: (proxyReq, req, res) => {
    // Add custom headers to bypass Expo's CORS middleware
    proxyReq.setHeader('Access-Control-Allow-Origin', '*');
    proxyReq.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    proxyReq.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  },
  onError: (err, req, res) => {
    console.log('Proxy error:', err.message);
    // Silently handle CORS errors to prevent console spam
    if (err.message.includes('Unauthorized request')) {
      return;
    }
  }
}));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Combined server running on http://0.0.0.0:${PORT}`);
  console.log(`Proxying to Expo on http://localhost:${EXPO_PORT}`);
});
