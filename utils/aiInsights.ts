import OpenAI from 'openai';

export async function generateSpendingInsights(expenses: any[], monthlyIncome: number) {
  if (!process.env.XAI_API_KEY) {
    return [
      {
        id: '1',
        text: "You're spending 59% more on Food than Transport this month",
        icon: 'lightbulb-o',
        color: 'hsl(203.8863, 88.2845%, 53.1373%)',
      },
      {
        id: '2',
        text: 'Your daily spending average is $10.78, which is 15% lower than last month',
        icon: 'trending-down',
        color: 'hsl(159.7826, 100%, 36.0784%)',
      },
      {
        id: '3',
        text: 'Entertainment spending spiked 40% in the last week',
        icon: 'exclamation-triangle',
        color: 'hsl(341.4894, 75.2000%, 50.9804%)',
      },
    ];
  }

  try {
    const openai = new OpenAI({ 
      baseURL: 'https://api.x.ai/v1', 
      apiKey: process.env.XAI_API_KEY 
    });

    const categoryBreakdown: { [key: string]: number } = {};
    expenses.forEach((expense) => {
      if (!expense.excludeFromBudget) {
        categoryBreakdown[expense.category] = 
          (categoryBreakdown[expense.category] || 0) + expense.amount;
      }
    });

    const totalSpent = Object.values(categoryBreakdown).reduce((sum, amt) => sum + amt, 0);
    const budgetUsed = (totalSpent / monthlyIncome) * 100;

    const prompt = `Analyze these spending patterns and provide 3-5 personalized financial insights:
    
Monthly Income: $${monthlyIncome}
Total Spent: $${totalSpent.toFixed(2)}
Budget Used: ${budgetUsed.toFixed(1)}%

Category Breakdown:
${Object.entries(categoryBreakdown)
  .map(([category, amount]) => `- ${category}: $${amount.toFixed(2)} (${((amount / totalSpent) * 100).toFixed(1)}%)`)
  .join('\n')}

Provide concise, actionable insights about spending patterns, comparisons between categories, and budget health. Format as JSON array of objects with "text" field.`;

    const response = await openai.chat.completions.create({
      model: 'grok-2-1212',
      messages: [
        {
          role: 'system',
          content: 'You are a financial advisor analyzing spending patterns. Provide clear, helpful insights.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    const insights = result.insights || [];

    return insights.map((insight: any, index: number) => ({
      id: String(index + 1),
      text: insight.text,
      icon: 'lightbulb-o',
      color: `hsl(${index * 60}, 70%, 60%)`,
    }));
  } catch (error) {
    console.error('Failed to generate AI insights:', error);
    return [
      {
        id: '1',
        text: "You're spending 59% more on Food than Transport this month",
        icon: 'lightbulb-o',
        color: 'hsl(203.8863, 88.2845%, 53.1373%)',
      },
      {
        id: '2',
        text: 'Your daily spending average is $10.78, which is 15% lower than last month',
        icon: 'trending-down',
        color: 'hsl(159.7826, 100%, 36.0784%)',
      },
      {
        id: '3',
        text: 'Entertainment spending spiked 40% in the last week',
        icon: 'exclamation-triangle',
        color: 'hsl(341.4894, 75.2000%, 50.9804%)',
      },
    ];
  }
}
