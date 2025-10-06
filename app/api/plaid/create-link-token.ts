
import { NextRequest, NextResponse } from 'next/server';

const PLAID_CLIENT_ID = process.env.PLAID_CLIENT_ID;
const PLAID_SECRET = process.env.PLAID_SECRET;
const PLAID_ENV = process.env.PLAID_ENV || 'sandbox'; // sandbox, development, or production

export async function POST(request: NextRequest) {
  try {
    const { user_id, products, account_type } = await request.json();

    if (!PLAID_CLIENT_ID || !PLAID_SECRET) {
      return NextResponse.json(
        { error: 'Plaid configuration missing' },
        { status: 500 }
      );
    }

    const response = await fetch(`https://${PLAID_ENV}.plaid.com/link/token/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: PLAID_CLIENT_ID,
        secret: PLAID_SECRET,
        user: {
          client_user_id: user_id,
        },
        client_name: 'Your Expense Tracker App',
        products: products,
        country_codes: ['US'],
        language: 'en',
        webhook: `${process.env.NEXT_PUBLIC_APP_URL}/api/plaid/webhook`,
        account_filters: account_type ? {
          depository: account_type === 'bank' ? { account_subtypes: ['checking', 'savings'] } : undefined,
          credit: account_type === 'credit' ? { account_subtypes: ['credit card'] } : undefined,
          loan: account_type === 'loan' ? { account_subtypes: ['student', 'mortgage', 'auto'] } : undefined,
          investment: account_type === 'investment' ? { account_subtypes: ['401k', 'ira', 'roth'] } : undefined,
        } : undefined,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Plaid API error:', data);
      return NextResponse.json(
        { error: 'Failed to create link token' },
        { status: response.status }
      );
    }

    return NextResponse.json({ link_token: data.link_token });

  } catch (error) {
    console.error('Error creating link token:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
