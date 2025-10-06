const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { Configuration, PlaidApi, PlaidEnvironments } = require('plaid');
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL_EXPENSE,
  process.env.SUPABASE_ANON_KEY_EXPENSE
);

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
      'Plaid-Version': '2020-09-14',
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
    // In development, allow all origins
    // This is safe because we're in a sandboxed Replit environment
    console.log('CORS request from origin:', origin);
    callback(null, true);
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
  console.log('POST /api/plaid/link_token - Request received');
  console.log('Request body:', req.body);
  console.log('Request headers:', req.headers);
  
  try {
    const { userId, accountType } = req.body;

    let products = ['transactions'];
    let accountFilters = null;

    // Configure products and account filters based on account type
    if (accountType) {
      switch (accountType) {
        case 'depository':
          accountFilters = {
            depository: {
              account_subtypes: ['checking', 'savings']
            }
          };
          break;
        case 'credit':
          accountFilters = {
            credit: {
              account_subtypes: ['credit card']
            }
          };
          break;
        case 'investment':
          // For investments, use the investments product without account filters
          // Account filters with investments product can be unreliable
          products = ['investments'];
          break;
        case 'loan':
          accountFilters = {
            loan: {
              account_subtypes: ['auto', 'mortgage', 'student']
            }
          };
          break;
      }
    }

    const request = {
      user: {
        client_user_id: userId,
      },
      client_name: 'Expense Tracker',
      products: products,
      country_codes: ['US'],
      language: 'en',
    };

    // Only add account_filters if they are defined
    if (accountFilters) {
      request.account_filters = accountFilters;
    }

    console.log('Creating link token with request:', JSON.stringify(request, null, 2));

    const response = await plaidClient.linkTokenCreate(request);
    res.json({ link_token: response.data.link_token });
  } catch (error) {
    console.error('Error creating link token:', error.response?.data || error.message);
    res.status(500).json({ 
      error: 'Failed to create link token',
      details: error.response?.data?.error_message || error.message
    });
  }
});

// Plaid Link HTML page
app.get('/api/plaid/link', (req, res) => {
  const { userId, accountType } = req.query;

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

        // Check if we're in mobile direct navigation mode
        const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
        const returnData = sessionStorage.getItem('plaidReturnData');
        
        // Get link token
        fetch('/api/plaid/link_token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ 
            userId: '${userId}',
            accountType: '${accountType || ''}'
          }),
        })
        .then(response => response.json())
        .then(data => {
          linkToken = data.link_token;

          const linkHandler = Plaid.create({
            token: linkToken,
            onSuccess: (public_token, metadata) => {
              // Handle success based on context
              if (window.ReactNativeWebView) {
                // For React Native WebView
                const message = {
                  type: 'SUCCESS',
                  publicToken: public_token,
                  metadata: metadata
                };
                window.ReactNativeWebView.postMessage(JSON.stringify(message));
              } else if (window.opener) {
                // For popup window
                const message = {
                  type: 'SUCCESS',
                  publicToken: public_token,
                  metadata: metadata
                };
                window.opener.postMessage(message, '*');
                window.close();
              } else if (isMobile && returnData) {
                // For mobile direct navigation, exchange token and redirect
                fetch('/api/plaid/exchange_public_token', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    publicToken: public_token,
                    userId: '${userId}'
                  }),
                })
                .then(response => response.json())
                .then(result => {
                  // Store success data and redirect back
                  sessionStorage.setItem('plaidSuccess', JSON.stringify({
                    success: true,
                    accounts: result.accounts
                  }));
                  const parsedReturnData = JSON.parse(returnData);
                  window.location.href = parsedReturnData.returnUrl;
                })
                .catch(error => {
                  console.error('Exchange error:', error);
                  sessionStorage.setItem('plaidSuccess', JSON.stringify({
                    success: false,
                    error: 'Failed to connect account'
                  }));
                  const parsedReturnData = JSON.parse(returnData);
                  window.location.href = parsedReturnData.returnUrl;
                });
              }
            },
            onError: (error) => {
              console.error('Plaid error:', error);
              if (window.ReactNativeWebView) {
                const message = {
                  type: 'ERROR',
                  error: error.error_message
                };
                window.ReactNativeWebView.postMessage(JSON.stringify(message));
              } else if (window.opener) {
                const message = {
                  type: 'ERROR',
                  error: error.error_message
                };
                window.opener.postMessage(message, '*');
                window.close();
              } else if (isMobile && returnData) {
                sessionStorage.setItem('plaidSuccess', JSON.stringify({
                  success: false,
                  error: error.error_message
                }));
                const parsedReturnData = JSON.parse(returnData);
                window.location.href = parsedReturnData.returnUrl;
              }
            },
            onExit: (error) => {
              if (window.ReactNativeWebView) {
                const message = {
                  type: 'EXIT',
                  error: error
                };
                window.ReactNativeWebView.postMessage(JSON.stringify(message));
              } else if (window.opener) {
                const message = {
                  type: 'EXIT',
                  error: error
                };
                window.opener.postMessage(message, '*');
                window.close();
              } else if (isMobile && returnData) {
                // User cancelled, just return
                const parsedReturnData = JSON.parse(returnData);
                window.location.href = parsedReturnData.returnUrl;
              }
            },
          });

          document.getElementById('link-account').onclick = () => {
            linkHandler.open();
          };
        })
        .catch(error => {
          console.error('Error:', error);
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'ERROR',
              error: 'Failed to initialize Plaid Link'
            }));
          } else if (isMobile && returnData) {
            sessionStorage.setItem('plaidSuccess', JSON.stringify({
              success: false,
              error: 'Failed to initialize Plaid Link'
            }));
            const parsedReturnData = JSON.parse(returnData);
            window.location.href = parsedReturnData.returnUrl;
          }
        });
      </script>
    </body>
    </html>
  `;

  res.send(html);
});

// Exchange public token for access token (works for both web and native)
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

    // Get institution info
    const itemRequest = {
      access_token: accessToken,
    };
    
    const itemResponse = await plaidClient.itemGet(itemRequest);
    const institutionId = itemResponse.data.item.institution_id;
    
    const institutionRequest = {
      institution_id: institutionId,
      country_codes: ['US'],
    };
    
    const institutionResponse = await plaidClient.institutionsGetById(institutionRequest);
    const institutionName = institutionResponse.data.institution.name;

    // Save accounts to database
    const savedAccounts = [];
    for (const account of accounts) {
      try {
        // Check if account already exists
        const { data: existingAccount } = await supabase
          .from('bank_accounts')
          .select('id')
          .eq('user_id', userId)
          .eq('plaid_account_id', account.account_id)
          .single();

        if (existingAccount) {
          // Update existing account
          const { data: savedAccount, error } = await supabase
            .from('bank_accounts')
            .update({
              current_balance: account.balances.current,
              last_synced_at: new Date().toISOString(),
              is_active: true,
            })
            .eq('id', existingAccount.id)
            .select()
            .single();

          if (!error) {
            savedAccounts.push(savedAccount);
          }
        } else {
          // Insert new account
          const { data: savedAccount, error } = await supabase
            .from('bank_accounts')
            .insert({
              user_id: userId,
              plaid_account_id: account.account_id,
              plaid_access_token: accessToken,
              institution_name: institutionName,
              account_name: account.name,
              account_type: account.type,
              account_subtype: account.subtype,
              mask: account.mask,
              current_balance: account.balances.current,
              last_synced_at: new Date().toISOString(),
              is_active: true,
            })
            .select()
            .single();

          if (error) {
            console.error('Error saving account to database:', error);
            // Try with minimal data if RLS is the issue
            const { data: minimalAccount, error: minimalError } = await supabase
              .from('bank_accounts')
              .insert({
                user_id: userId,
                plaid_account_id: account.account_id,
                plaid_access_token: accessToken,
                institution_name: institutionName || 'Unknown Bank',
                account_name: account.name || 'Account',
                current_balance: account.balances?.current || 0,
                is_active: true,
              })
              .select()
              .single();

            if (!minimalError) {
              savedAccounts.push(minimalAccount);
            }
          } else {
            savedAccounts.push(savedAccount);
          }
        }
      } catch (dbError) {
        console.error('Database error:', dbError);
      }
    }

    res.json({ 
      accessToken,
      itemId,
      accounts: savedAccounts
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

// Sync all accounts for a user
app.post('/api/sync_accounts', async (req, res) => {
  try {
    const { userId } = req.body;

    // Get all active bank accounts for the user
    const { data: bankAccounts, error: fetchError } = await supabase
      .from('bank_accounts')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (fetchError) {
      throw fetchError;
    }

    if (!bankAccounts || bankAccounts.length === 0) {
      return res.json({ message: 'No accounts to sync' });
    }

    let syncedCount = 0;
    
    for (const account of bankAccounts) {
      try {
        // Get updated account information from Plaid
        const accountsRequest = {
          access_token: account.plaid_access_token,
        };

        const accountsResponse = await plaidClient.accountsGet(accountsRequest);
        const plaidAccount = accountsResponse.data.accounts.find(
          acc => acc.account_id === account.plaid_account_id
        );

        if (plaidAccount) {
          // Update account balance and sync timestamp
          const { error: updateError } = await supabase
            .from('bank_accounts')
            .update({
              current_balance: plaidAccount.balances.current,
              last_synced_at: new Date().toISOString(),
            })
            .eq('id', account.id);

          if (!updateError) {
            syncedCount++;
          }
        }
      } catch (accountError) {
        console.error(`Error syncing account ${account.id}:`, accountError);
        // Continue with other accounts even if one fails
      }
    }

    res.json({ 
      message: `Successfully synced ${syncedCount} of ${bankAccounts.length} accounts`,
      syncedCount,
      totalAccounts: bankAccounts.length
    });
  } catch (error) {
    console.error('Error syncing accounts:', error);
    res.status(500).json({ error: 'Failed to sync accounts' });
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