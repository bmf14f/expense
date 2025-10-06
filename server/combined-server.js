const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { Configuration, PlaidApi, PlaidEnvironments } = require('plaid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const EXPO_PORT = 8081;

// Plaid configuration
const plaidConfig = new Configuration({
  basePath: process.env.PLAID_ENV === 'production' ? PlaidEnvironments.production : PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

const plaidClient = new PlaidApi(plaidConfig);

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

// Parse JSON bodies
app.use(express.json());

// Serve static files for the web app
app.use(express.static(path.join(__dirname, '../dist')));

// API routes can be added here
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Plaid Link Token endpoint
app.post('/api/plaid/link_token', async (req, res) => {
  try {
    const { userId } = req.body;

    const request = {
      user: {
        client_user_id: userId,
      },
      client_name: 'Expense Tracker',
      products: ['transactions'],
      country_codes: ['US'],
      language: 'en',
    };

    const response = await plaidClient.linkTokenCreate(request);
    res.json({ link_token: response.data.link_token });
  } catch (error) {
    console.error('Error creating link token:', error);
    res.status(500).json({ error: 'Failed to create link token' });
  }
});

// Plaid Link HTML page
app.get('/api/plaid/link', (req, res) => {
  const { userId } = req.query;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Connect Bank Account</title>
      <script src="https://cdn.plaid.com/link/v2/stable/link-initialize.js"></script>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          margin: 0;
          padding: 20px;
          background-color: #f8f9fa;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
        }
        .container {
          text-align: center;
          max-width: 400px;
        }
        .connect-btn {
          background-color: #007bff;
          color: white;
          border: none;
          border-radius: 8px;
          padding: 16px 32px;
          font-size: 18px;
          font-weight: 600;
          cursor: pointer;
          margin-top: 20px;
          width: 100%;
        }
        .connect-btn:hover {
          background-color: #0056b3;
        }
        .loading {
          display: none;
          margin-top: 20px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h2>Securely Connect Your Bank Account</h2>
        <p>We use bank-level security to connect to your account and will never store your banking credentials.</p>

        <button id="link-account" class="connect-btn">Connect Account</button>
        <div id="loading" class="loading">Connecting...</div>
      </div>

      <script>
        let linkToken = null;

        // Get link token
        fetch('/api/plaid/link_token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ userId: '${userId}' }),
        })
        .then(response => response.json())
        .then(data => {
          linkToken = data.link_token;

          const linkHandler = Plaid.create({
            token: linkToken,
            onSuccess: (public_token, metadata) => {
              window.ReactNativeWebView?.postMessage(JSON.stringify({
                type: 'SUCCESS',
                publicToken: public_token,
                metadata: metadata
              }));
            },
            onError: (error) => {
              window.ReactNativeWebView?.postMessage(JSON.stringify({
                type: 'ERROR',
                error: error.error_message
              }));
            },
            onExit: (error) => {
              window.ReactNativeWebView?.postMessage(JSON.stringify({
                type: 'EXIT',
                error: error
              }));
            },
          });

          document.getElementById('link-account').onclick = () => {
            linkHandler.open();
          };
        })
        .catch(error => {
          console.error('Error:', error);
          window.ReactNativeWebView?.postMessage(JSON.stringify({
            type: 'ERROR',
            error: 'Failed to initialize Plaid Link'
          }));
        });
      </script>
    </body>
    </html>
  `;

  res.send(html);
});

// Exchange public token for access token
app.post('/api/plaid/exchange_public_token', async (req, res) => {
  try {
    const { publicToken, userId } = req.body;

    const request = {
      public_token: publicToken,
    };

    const response = await plaidClient.itemPublicTokenExchange(request);
    const accessToken = response.data.access_token;
    const itemId = response.data.item_id;

    // Get account info
    const accountsRequest = {
      access_token: accessToken,
    };

    const accountsResponse = await plaidClient.accountsGet(accountsRequest);
    const accounts = accountsResponse.data.accounts;

    res.json({ 
      accessToken,
      itemId,
      accounts
    });
  } catch (error) {
    console.error('Error exchanging public token:', error);
    res.status(500).json({ error: 'Failed to exchange public token' });
  }
});

// Get transactions
app.post('/api/plaid/transactions', async (req, res) => {
  try {
    const { accessToken, startDate, endDate } = req.body;

    const request = {
      access_token: accessToken,
      start_date: startDate,
      end_date: endDate,
    };

    const response = await plaidClient.transactionsGet(request);
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});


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