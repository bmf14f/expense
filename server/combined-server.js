const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { Configuration, PlaidApi, PlaidEnvironments, Products, CountryCodes } = require('plaid');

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

// Plaid configuration
const PLAID_CLIENT_ID = process.env.PLAID_CLIENT_ID;
const PLAID_SECRET = process.env.PLAID_SECRET;
const PLAID_ENV = process.env.PLAID_ENV || 'sandbox';

const configuration = new Configuration({
  basePath: PlaidEnvironments[PLAID_ENV],
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': PLAID_CLIENT_ID,
      'PLAID-SECRET': PLAID_SECRET,
    },
  },
});

const client = new PlaidApi(configuration);

// In-memory storage for access tokens (use database in production)
// WARNING: Access tokens will be lost on server restart - implement database storage for production
const accessTokens = new Map();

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

// Plaid API routes
app.post('/api/create_link_token', async (req, res) => {
  try {
    const { accountType } = req.body;
    
    let products = [Products.Auth, Products.Transactions];
    if (accountType === 'investment') {
      products = [Products.Investments];
    } else if (accountType === 'loan') {
      products = [Products.Liabilities];
    }

    const configs = {
      user: {
        client_user_id: 'user-' + Math.random().toString(36).substr(2, 9),
      },
      client_name: 'Expense Tracker',
      products: products,
      country_codes: ['US'],
      language: 'en',
      redirect_uri: `${BASE_URL}/plaid-return`,
    };

    const createTokenResponse = await client.linkTokenCreate(configs);
    res.json(createTokenResponse.data);
  } catch (error) {
    console.error('Error creating link token:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/exchange_public_token', async (req, res) => {
  try {
    const { public_token } = req.body;
    
    const response = await client.itemPublicTokenExchange({
      public_token: public_token,
    });
    
    const accessToken = response.data.access_token;
    const itemId = response.data.item_id;
    
    // Store access token (use database in production)
    accessTokens.set(itemId, accessToken);
    
    res.json({ item_id: itemId });
  } catch (error) {
    console.error('Error exchanging public token:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/get_account_data', async (req, res) => {
  try {
    const { item_id, account_type } = req.body;
    const accessToken = accessTokens.get(item_id);
    
    if (!accessToken) {
      return res.status(400).json({ error: 'Invalid item_id' });
    }

    let accountData = {
      itemId: item_id,
      accountType: account_type,
      transactions: [],
      holdings: [],
      securities: [],
      liabilities: null,
    };

    // Get accounts
    const accountsResponse = await client.accountsGet({
      access_token: accessToken,
    });
    
    const accounts = accountsResponse.data.accounts;
    if (accounts.length > 0) {
      const account = accounts[0]; // Use first account for simplicity
      accountData.institution = accountsResponse.data.item.institution_id;
      accountData.accountName = account.name;
      accountData.mask = account.mask;
      accountData.currentBalance = account.balances.current;
      accountData.availableBalance = account.balances.available;
      accountData.accountId = account.account_id;
    }

    // Get transactions for bank/credit accounts
    if (account_type === 'bank' || account_type === 'credit') {
      try {
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
        
        const transactionsResponse = await client.transactionsGet({
          access_token: accessToken,
          start_date: thirtyDaysAgo.toISOString().split('T')[0],
          end_date: now.toISOString().split('T')[0],
        });
        
        accountData.transactions = transactionsResponse.data.transactions.slice(0, 10); // Limit to 10 recent transactions
      } catch (transactionError) {
        console.error('Error fetching transactions:', transactionError);
      }
    }

    // Get investments data
    if (account_type === 'investment') {
      try {
        const holdingsResponse = await client.investmentsHoldingsGet({
          access_token: accessToken,
        });
        
        accountData.holdings = holdingsResponse.data.holdings;
        accountData.securities = holdingsResponse.data.securities;
      } catch (investmentError) {
        console.error('Error fetching investment data:', investmentError);
      }
    }

    // Get liabilities data
    if (account_type === 'loan') {
      try {
        const liabilitiesResponse = await client.liabilitiesGet({
          access_token: accessToken,
        });
        
        accountData.liabilities = liabilitiesResponse.data.liabilities;
      } catch (liabilityError) {
        console.error('Error fetching liability data:', liabilityError);
      }
    }

    res.json(accountData);
  } catch (error) {
    console.error('Error getting account data:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/plaid-return', (req, res) => {
  const { public_token, error } = req.query;
  
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Plaid Connection Complete</title>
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
            background: ${error ? '#fee2e2' : '#f0f9ff'};
            color: ${error ? '#991b1b' : '#1e40af'};
            padding: 20px;
            text-align: center;
          }
          .icon {
            font-size: 4rem;
            margin-bottom: 1rem;
          }
          h1 {
            margin-bottom: 1rem;
          }
          p {
            font-size: 1.1rem;
            line-height: 1.6;
            max-width: 400px;
          }
          .button {
            background: ${error ? '#dc2626' : '#2563eb'};
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 16px;
            margin-top: 20px;
            cursor: pointer;
          }
        </style>
      </head>
      <body>
        <div class="icon">${error ? '❌' : '✅'}</div>
        <h1>${error ? 'Connection Failed' : 'Success!'}</h1>
        <p>
          ${error 
            ? 'There was an issue connecting your account. Please try again.'
            : 'Your account has been connected successfully! You can now return to the app.'
          }
        </p>
        <p>
          <strong>You can close this browser window and return to the app.</strong>
        </p>
        
        <script>
          // Store the result for the app to retrieve
          const result = {
            success: ${!error},
            public_token: '${public_token || ''}',
            error: '${error || ''}'
          };
          
          // Try to communicate with the app via URL scheme (if supported)
          setTimeout(() => {
            if (result.success) {
              // You could implement a custom URL scheme here
              window.location.href = 'expensetracker://plaid-success?token=' + encodeURIComponent(result.public_token);
            }
          }, 2000);
        </script>
      </body>
    </html>
  `);
});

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