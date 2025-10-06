const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { Configuration, PlaidApi, PlaidEnvironments, Products } = require('plaid');

const app = express();
const PORT = 5000;
const EXPO_PORT = 8081;

app.use(cors({
  origin: [
    'https://a43aee91-a57e-4974-a824-f5e56676cef8-00-1ro7unxbrlbat.kirk.replit.dev',
    'http://localhost:8081',
    'http://0.0.0.0:5000',
    'exp://tneyynu-anonymous-8081.exp.direct'
  ],
  credentials: true
}));
app.use(bodyParser.json());

const configuration = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV || 'sandbox'],
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

const plaidClient = new PlaidApi(configuration);

const accessTokenStore = new Map();

app.post('/api/create_link_token', async (req, res) => {
  try {
    const { userId, accountType } = req.body;
    
    let products = [Products.Auth];
    
    if (accountType === 'Bank Account' || accountType === 'Credit Card') {
      products.push(Products.Transactions);
    } else if (accountType === 'Investment Account') {
      products = [Products.Investments];
    } else if (accountType === 'Loan Account') {
      products = [Products.Liabilities];
    }
    
    const configs = {
      user: {
        client_user_id: userId || 'user-id',
      },
      client_name: 'Expense Tracker',
      products: products,
      country_codes: ['US'],
      language: 'en',
    };

    const createTokenResponse = await plaidClient.linkTokenCreate(configs);
    res.json(createTokenResponse.data);
  } catch (error) {
    console.error('Error creating link token:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/exchange_public_token', async (req, res) => {
  try {
    const { publicToken, accountType } = req.body;
    
    const response = await plaidClient.itemPublicTokenExchange({
      public_token: publicToken,
    });

    const accessToken = response.data.access_token;
    const itemId = response.data.item_id;

    accessTokenStore.set(itemId, {
      accessToken,
      accountType,
      createdAt: new Date(),
    });

    res.json({ itemId });
  } catch (error) {
    console.error('Error exchanging public token:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/get_account_data', async (req, res) => {
  try {
    const { itemId } = req.body;
    
    const storedData = accessTokenStore.get(itemId);
    if (!storedData) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const { accessToken, accountType } = storedData;
    let accountData = {
      itemId,
      accountType,
    };

    if (accountType === 'Bank Account' || accountType === 'Credit Card') {
      const balanceResponse = await plaidClient.accountsBalanceGet({
        access_token: accessToken,
      });

      const account = balanceResponse.data.accounts[0];
      accountData.account = {
        accountId: account.account_id,
        name: account.name,
        mask: account.mask,
        type: account.type,
        subtype: account.subtype,
        currentBalance: account.balances.current,
        availableBalance: account.balances.available,
      };

      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const transactionsResponse = await plaidClient.transactionsGet({
        access_token: accessToken,
        start_date: startDate,
        end_date: endDate,
      });

      let transactions = transactionsResponse.data.transactions;
      const total_transactions = transactionsResponse.data.total_transactions;

      while (transactions.length < total_transactions) {
        const paginatedResponse = await plaidClient.transactionsGet({
          access_token: accessToken,
          start_date: startDate,
          end_date: endDate,
          options: {
            offset: transactions.length,
          },
        });
        transactions = transactions.concat(paginatedResponse.data.transactions);
      }

      accountData.transactions = transactions.map(t => ({
        id: t.transaction_id,
        amount: t.amount,
        date: t.date,
        name: t.name,
        category: t.category,
      }));

      accountData.institution = balanceResponse.data.item?.institution_id;
      
    } else if (accountType === 'Investment Account') {
      const holdingsResponse = await plaidClient.investmentsHoldingsGet({
        access_token: accessToken,
      });

      accountData.holdings = holdingsResponse.data.holdings.map(h => ({
        accountId: h.account_id,
        securityId: h.security_id,
        quantity: h.quantity,
        institutionPrice: h.institution_price,
        institutionValue: h.institution_value,
      }));

      accountData.securities = holdingsResponse.data.securities.map(s => ({
        securityId: s.security_id,
        name: s.name,
        tickerSymbol: s.ticker_symbol,
        type: s.type,
      }));

      const account = holdingsResponse.data.accounts[0];
      accountData.account = {
        accountId: account.account_id,
        name: account.name,
        mask: account.mask,
        type: account.type,
        subtype: account.subtype,
        currentBalance: account.balances.current,
      };

    } else if (accountType === 'Loan Account') {
      const liabilitiesResponse = await plaidClient.liabilitiesGet({
        access_token: accessToken,
      });

      accountData.liabilities = liabilitiesResponse.data.liabilities;

      const account = liabilitiesResponse.data.accounts[0];
      accountData.account = {
        accountId: account.account_id,
        name: account.name,
        mask: account.mask,
        type: account.type,
        subtype: account.subtype,
        currentBalance: account.balances.current,
      };
    }

    res.json(accountData);
  } catch (error) {
    console.error('Error getting account data:', error);
    res.status(500).json({ error: error.message });
  }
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
  console.log(`Environment: ${process.env.PLAID_ENV || 'sandbox'}`);
});
