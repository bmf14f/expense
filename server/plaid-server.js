const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { Configuration, PlaidApi, PlaidEnvironments, Products } = require('plaid');

const app = express();
const PORT = 3000;

app.use(cors());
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

app.post('/api/create_link_token', async (req, res) => {
  try {
    const { userId, accountType } = req.body;
    
    let products = [Products.Auth];
    
    if (accountType === 'Bank Account' || accountType === 'Credit Card') {
      products.push(Products.Transactions);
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
    const { publicToken } = req.body;
    
    const response = await plaidClient.itemPublicTokenExchange({
      public_token: publicToken,
    });

    const accessToken = response.data.access_token;
    const itemId = response.data.item_id;

    res.json({ accessToken, itemId });
  } catch (error) {
    console.error('Error exchanging public token:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/get_balances', async (req, res) => {
  try {
    const { accessToken } = req.body;
    
    const balanceResponse = await plaidClient.accountsBalanceGet({
      access_token: accessToken,
    });

    res.json({
      accounts: balanceResponse.data.accounts,
      item: balanceResponse.data.item,
    });
  } catch (error) {
    console.error('Error fetching balances:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/get_transactions', async (req, res) => {
  try {
    const { accessToken, startDate, endDate } = req.body;
    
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

    res.json({
      transactions: transactions,
      accounts: transactionsResponse.data.accounts,
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Plaid server running on http://0.0.0.0:${PORT}`);
});
