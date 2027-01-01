import { jsonResponse, optionsResponse } from './_gemini.js';

export async function onRequestOptions({ request }) {
  return optionsResponse(request, 'GET, OPTIONS');
}

export async function onRequestGet({ request }) {
  const plans = [
    {
      id: 'free',
      name: 'Free Forever',
      tagline: 'Genuine core learning workspace open to every student worldwide with no card and no expiry.',
      bestFor: 'Any student getting started',
      priceMonthlyNpr: 0,
      priceYearlyNpr: 0,
      enabled: true,
      availableNow: true,
      features: [
        'Student dashboard & study planner',
        'AI Tutor with daily allowance',
        'Basic quizzes & flashcards',
        'Notes, tasks & Mistake Vault',
        'Community & learning resources',
      ],
      limits: {
        aiMessagesPerDay: 20,
        quizGenerationsPerDay: 3,
        answerChecksPerDay: 3,
        podcastsPerDay: 1,
        examPlansPerDay: 1,
        storageMb: 50,
      },
    },
    {
      id: 'plus',
      name: 'Plus',
      tagline: 'Extra daily AI tutoring, quizzes, and revision capacity for regular exam prep.',
      bestFor: 'Active students revising daily',
      priceMonthlyNpr: 299,
      priceYearlyNpr: 2990,
      enabled: true,
      availableNow: true,
      recommended: true,
      features: [
        'Higher AI Tutor daily allowance',
        'More quiz & answer-check capacity',
        'Extended podcast & study plan generation',
        'More workspace storage',
      ],
      limits: {
        aiMessagesPerDay: 100,
        quizGenerationsPerDay: 15,
        answerChecksPerDay: 15,
        podcastsPerDay: 5,
        examPlansPerDay: 5,
        storageMb: 500,
      },
    },
    {
      id: 'premium',
      name: 'Premium',
      tagline: 'High-capacity AI study workflow for intensive board and entrance exam seasons.',
      bestFor: 'Dedicated exam preparation',
      priceMonthlyNpr: 499,
      priceYearlyNpr: 4990,
      enabled: true,
      availableNow: true,
      features: [
        'Generous daily AI Tutor allowance',
        'High quiz, grading & study studio limits',
        'Larger study storage allowance',
        'Priority support access',
      ],
      limits: {
        aiMessagesPerDay: 250,
        quizGenerationsPerDay: 40,
        answerChecksPerDay: 40,
        podcastsPerDay: 15,
        examPlansPerDay: 15,
        storageMb: 2048,
      },
    },
  ];

  return jsonResponse(
    request,
    {
      currency: 'NPR',
      supportedCurrencies: ['NPR'],
      updatedAt: new Date().toISOString(),
      plans,
    },
    200,
    'GET, OPTIONS',
  );
}
