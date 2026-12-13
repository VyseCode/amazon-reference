/**
 * Simulated payment adapter. Real logic (validation, totals) stays in services;
 * only the external charge is simulated here. Test cards only — labeled in UI.
 */
export interface PaymentAdapter {
  charge(input: {
    amountCents: number;
    cardLast4: string;
    cardNumber?: string;
  }): Promise<{ approved: boolean; authCode: string; message: string }>;
}

export class SimulatedPaymentAdapter implements PaymentAdapter {
  async charge(input: {
    amountCents: number;
    cardLast4: string;
    cardNumber?: string;
  }) {
    // Deterministic simulated outcomes for well-known test numbers.
    if (input.cardNumber === "4000000000000002") {
      return { approved: false, authCode: "", message: "Card declined (simulated)." };
    }
    if (input.cardNumber === "4000000000009995") {
      return { approved: false, authCode: "", message: "Insufficient funds (simulated)." };
    }
    const authCode = `SIM-${input.cardLast4}-${input.amountCents}`;
    return { approved: true, authCode, message: "Approved (simulated)." };
  }
}

export const paymentAdapter: PaymentAdapter = new SimulatedPaymentAdapter();

export const TEST_CARDS = [
  { label: "Visa test •••• 4242", number: "4242424242424242", last4: "4242", brand: "Visa" },
  { label: "Mastercard test •••• 5555", number: "5555555555555555", last4: "5555", brand: "Mastercard" },
  { label: "Declined test •••• 0002", number: "4000000000000002", last4: "0002", brand: "Visa" },
] as const;

export function isTestCard(number: string): boolean {
  return TEST_CARDS.some((c) => c.number === number);
}

export function cardBrand(number: string): string {
  if (number.startsWith("4")) return "Visa";
  if (number.startsWith("5")) return "Mastercard";
  if (number.startsWith("3")) return "Amex";
  return "Card";
}
