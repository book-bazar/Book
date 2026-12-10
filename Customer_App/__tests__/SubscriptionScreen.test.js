import { canProceedToSubscription } from '../src/screens/subscription/SubscriptionScreen';

describe('subscription access guard', () => {
  test('allows clicking subscribe even when plan verification reports a mismatch', () => {
    expect(canProceedToSubscription(false, 'Subscription service is being updated.')).toBe(true);
  });

  test('blocks subscription while plans are still being checked', () => {
    expect(canProceedToSubscription(true, '')).toBe(false);
  });
});
