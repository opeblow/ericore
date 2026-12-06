export const stage = Object.freeze({ name: 'feedback', consumes: ['operator_approved_report'], produces: ['feedback_receipt'], implementation: 'partial' });

export function validateFeedbackDraft({ area, text }) {
  const areas = new Set(['api', 'documentation', 'data', 'security', 'other']);
  if (!areas.has(area)) throw new Error('Unsupported feedback area');
  const message = String(text || '').trim();
  if (message.length < 20 || message.length > 4000) throw new Error('Feedback must be between 20 and 4,000 characters');
  return { area, text: message, requiresOperatorReview: true, sent: false };
}
