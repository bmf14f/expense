
import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

const PLAID_CLIENT_ID = process.env.PLAID_CLIENT_ID;
const PLAID_SECRET = process.env.PLAID_SECRET;
const PLAID_ENV = process.env.PLAID_ENV || 'sandbox';

export async function POST(request: NextRequest) {
  try {
    const { public_token, user_id, metadata } = await request.json();

    if (!PLAID_CLIENT_ID || !PLAID_SECRET) {
      return NextResponse.json(
        { error: 'Plaid configuration missing' },
        { status: 500 }
      );
    }

    // Exchange public token for access token
    const exchangeResponse = await fetch(`https://${PLAID_ENV}.plaid.com/item/public_token/exchange`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: PLAID_CLIENT_ID,
        secret: PLAID_SECRET,
        public_token: public_token,
      }),
    });

    const exchangeData = await exchangeResponse.json();

    if (!exchangeResponse.ok) {
      console.error('Plaid exchange error:', exchangeData);
      return NextResponse.json(
        { error: 'Failed to exchange token' },
        { status: exchangeResponse.status }
      );
    }

    const { access_token, item_id } = exchangeData;

    // Get account info
    const accountsResponse = await fetch(`https://${PLAID_ENV}.plaid.com/accounts/get`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: PLAID_CLIENT_ID,
        secret: PLAID_SECRET,
        access_token: access_token,
      }),
    });

    const accountsData = await accountsResponse.json();

    if (!accountsResponse.ok) {
      console.error('Plaid accounts error:', accountsData);
      return NextResponse.json(
        { error: 'Failed to get account info' },
        { status: accountsResponse.status }
      );
    }

    // Store account info in Supabase
    const account = accountsData.accounts[0]; // Take the first account
    const institution = metadata.institution;

    const { data: bankAccount, error } = await supabase
      .from('bank_accounts')
      .insert({
        user_id: user_id,
        plaid_account_id: account.account_id,
        plaid_access_token: access_token,
        institution_name: institution.name,
        account_name: account.name,
        account_type: account.type,
        account_subtype: account.subtype,
        mask: account.mask,
        current_balance: account.balances.current,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to save account info' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      account_name: account.name,
      mask: account.mask,
      current_balance: account.balances.current,
      available_balance: account.balances.available,
      plaid_account_id: account.account_id,
      institution_name: institution.name,
      access_token: access_token,
    });

  } catch (error) {
    console.error('Error exchanging public token:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
