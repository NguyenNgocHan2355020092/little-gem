import { HttpError } from "./domain.js";
/** Implement against the chosen provider's sandbox after tax/account registration.
 * requestKey must be stable across retries; never issue twice after a timeout.
 * The provider's accepted response, not the browser, establishes issuance.
 */
export interface InvoiceProvider {
  readonly enabled: boolean;
  issue(input: { orderId: string; requestKey: string }): Promise<{
    providerInvoiceId: string;
    invoiceNumber: string;
    lookupUrl: string;
  }>;
}
export const invoiceProvider: InvoiceProvider = {
  enabled: false,
  async issue() {
    throw new HttpError(
      503,
      "Chưa cấu hình nhà cung cấp hóa đơn điện tử; chưa thể phát hành.",
    );
  },
};
