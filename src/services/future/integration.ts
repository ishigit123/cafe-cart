// Boundaries for future backend integration (Spring Boot + PostgreSQL + Razorpay).
// Types only — nothing here is implemented or called in the MVP.
//
// Security notes for the future implementation:
//  - Razorpay key secrets and webhook secrets live only on the server.
//  - The browser would receive a short-lived Razorpay order id and the public key id.
//  - Payment success is trusted only after the server verifies the webhook signature.

import type { Paise } from '../../domain/money'
import type { OrderDraft } from '../../domain/types'

export interface SubmittedOrder {
  orderId: string
  status: 'submitted' | 'confirmed' | 'awaiting-payment' | 'paid' | 'cancelled'
  /** Final amount confirmed by the baker. */
  amount?: Paise
}

export interface OrderService {
  submit(draft: OrderDraft): Promise<SubmittedOrder>
  status(orderId: string): Promise<SubmittedOrder>
}

export interface PaymentIntent {
  provider: 'razorpay'
  /** Razorpay order id created server-side. */
  providerOrderId: string
  /** Public key id only — never a secret. */
  publicKeyId: string
  amount: Paise
  currency: string
}

export interface PaymentService {
  createIntent(orderId: string): Promise<PaymentIntent>
}
