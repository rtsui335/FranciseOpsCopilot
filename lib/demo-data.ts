export const demoStores = [
  { id: "11111111-1111-4111-8111-111111111111", name: "Downtown Flagship", location: "Austin, TX", created_at: "2026-01-10T00:00:00Z" },
  { id: "22222222-2222-4222-8222-222222222222", name: "Riverside", location: "Nashville, TN", created_at: "2026-01-08T00:00:00Z" },
  { id: "33333333-3333-4333-8333-333333333333", name: "North Hills", location: "Raleigh, NC", created_at: "2026-01-05T00:00:00Z" },
];

const revenue = [8240, 7910, 8650, 9120, 10380, 11040, 9480, 8860, 9310, 9760, 10520, 11480, 10920, 12140];

export function getDemoMetrics(storeId: string) {
  const daily = revenue.map((amount, index) => {
    const date = new Date("2026-08-07T12:00:00Z");
    date.setUTCDate(date.getUTCDate() + index);
    const transactions = Math.round(amount / 24.5);
    const laborPercent = 27 + ((index * 7) % 5);
    return {
      day: date.toISOString(),
      revenue: amount,
      transactions,
      refunds: index % 4 === 0 ? 12 : 7,
      labor_cost: Math.round(amount * laborPercent) / 100,
      labor_hours: 92 + (index % 4) * 4,
      labor_percent: laborPercent,
      refund_rate: (index % 4 === 0 ? 12 : 7) / transactions,
    };
  });

  return {
    storeId,
    storeName: demoStores.find((store) => store.id === storeId)?.name ?? "Demo Store",
    daily,
    reviews: [
      { review_date: "2026-08-20", rating: 5, review_text: "Fast service, friendly team, and everything was spotless." },
      { review_date: "2026-08-18", rating: 4, review_text: "Great experience. Lunch rush was a little slow." },
      { review_date: "2026-08-15", rating: 5, review_text: "Consistently excellent—my favorite location." },
    ],
    healthScore: 82,
    alerts: [{ level: "medium" as const, text: "Labor percentage is slightly above target on peak days." }],
    actionPlan: [
      { priority: 1, issue: "Tune peak-hour staffing", evidence: "Labor reached 31% on several high-volume days.", nextStep: "Compare hourly demand with scheduled coverage for the last two weekends." },
      { priority: 2, issue: "Protect service speed", evidence: "One recent review mentioned slower lunch service.", nextStep: "Assign a dedicated expeditor between 11:30 AM and 1:30 PM." },
      { priority: 3, issue: "Build on customer loyalty", evidence: "Recent customer sentiment averages 4.7 stars.", nextStep: "Invite repeat guests into the loyalty program at checkout." },
    ],
  };
}
