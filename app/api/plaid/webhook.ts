
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const webhook = await request.json();
    
    console.log('Plaid webhook received:', webhook);

    // Handle different webhook types
    switch (webhook.webhook_type) {
      case 'TRANSACTIONS':
        // Handle transaction updates
        console.log('Transaction webhook:', webhook.webhook_code);
        break;
      case 'ITEM':
        // Handle item updates (errors, etc.)
        console.log('Item webhook:', webhook.webhook_code);
        break;
      default:
        console.log('Unknown webhook type:', webhook.webhook_type);
    }

    return NextResponse.json({ status: 'success' });

  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
