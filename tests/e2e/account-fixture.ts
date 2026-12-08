import { test as base, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
export type { Page } from '@playwright/test';
export { expect };
export const test = base.extend<{ account: void }>({
  request: async ({ context }, use) => {
    await use(context.request);
  },
  account: [
    async ({ request }, use) => {
      const response = await request.post('/api/auth/register', {
        data: { email: 'test-' + randomUUID() + '@example.com', password: 'LocalTestPassword!42' },
      });
      expect(response.status()).toBe(201);
      await use();
    },
    { auto: true },
  ],
});
