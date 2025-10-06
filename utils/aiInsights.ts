type Expense = {
  amount: number;
  description: string;
  category: string;
  date: Date;
  excludeFromBudget?: boolean;
};

type Insight = {
  id: string;
  text: string;
  color: string;
};

export async function generateSpendingInsights(
  expenses: Expense[],
  monthlyIncome: number
): Promise<Insight[]> {
  const XAI_API_KEY = process.env.EXPO_PUBLIC_XAI_API_KEY || process.env.XAI_API_KEY;

  if (!XAI_API_KEY) {
    return getMockInsights(expenses, monthlyIncome);
  }

  try {
    const categoryTotals: Record<string, number> = {};
    let totalSpent = 0;

    expenses.forEach((expense) => {
      if (!expense.excludeFromBudget) {
        totalSpent += expense.amount;
        categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
      }
    });

    const topCategory = Object.entries(categoryTotals).reduce((max, [cat, amount]) =>
      amount > (max[1] || 0) ? [cat, amount] : max, ['', 0]
    );

    const prompt = `Analyze spending patterns and provide 3 brief financial insights:
- Total spent: $${totalSpent.toFixed(2)} (Income: $${monthlyIncome})
- Top category: ${topCategory[0]} ($${topCategory[1]})
- Number of transactions: ${expenses.length}

Provide exactly 3 short insights (max 15 words each) about spending habits, savings opportunities, or budget recommendations.
Format: One insight per line, no numbering or bullets.`;

    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${XAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'grok-2-latest',
        messages: [
          {
            role: 'system',
            content: 'You are a financial advisor providing brief, actionable spending insights.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: 150,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      throw new Error(`X.AI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const insightsText = data.choices[0].message.content.trim();
    const insightsArray = insightsText.split('\n').filter((line: string) => line.trim());

    const colors = ['hsl(142, 76%, 36%)', 'hsl(217, 91%, 60%)', 'hsl(36, 100%, 50%)'];

    return insightsArray.slice(0, 3).map((text: string, index: number) => ({
      id: `insight-${index + 1}`,
      text: text.replace(/^[-•*]\s*/, '').trim(),
      color: colors[index] || colors[0],
    }));
  } catch (error) {
    console.error('Error generating AI insights:', error);
    return getMockInsights(expenses, monthlyIncome);
  }
}

function getMockInsights(expenses: Expense[], monthlyIncome: number): Insight[] {
  const categoryTotals: Record<string, number> = {};
  let totalSpent = 0;

  expenses.forEach((expense) => {
    if (!expense.excludeFromBudget) {
      totalSpent += expense.amount;
      categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
    }
  });

  const topCategory = Object.entries(categoryTotals).reduce((max, [cat, amount]) =>
    amount > (max[1] || 0) ? [cat, amount] : max, ['', 0]
  );

  const percentOfIncome = monthlyIncome > 0 ? (totalSpent / monthlyIncome) * 100 : 0;

  return [
    {
      id: 'insight-1',
      text: `You've spent ${percentOfIncome.toFixed(0)}% of your monthly income so far`,
      color: 'hsl(142, 76%, 36%)',
    },
    {
      id: 'insight-2',
      text: `${topCategory[0]} is your highest spending category at $${topCategory[1]?.toFixed(2) || 0}`,
      color: 'hsl(217, 91%, 60%)',
    },
    {
      id: 'insight-3',
      text: `You have ${expenses.length} transactions this month`,
      color: 'hsl(36, 100%, 50%)',
    },
  ];
}
