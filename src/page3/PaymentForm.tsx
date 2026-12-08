import { useState } from 'react';
import { TextField } from './TextField';
const imgCreditCard = "/assets/page3-update/PaymentForm-imgCreditCard.svg";
const imgTick = "/assets/page3-update/PaymentForm-imgTick.svg";
const imgWallet = "/assets/page3-update/PaymentForm-imgWallet.svg";
const imgTick1 = "/assets/page3-update/PaymentForm-imgTick1.svg";
const imgCreditCard1 = "/assets/page3-update/PaymentForm-imgCreditCard1.svg";
const imgCvcHelp = "/assets/page3-update/PaymentForm-imgCvcHelp.svg";
const imgLock = "/assets/page3-update/PaymentForm-imgLock.svg";
const imgSecureTransaction = "/assets/page3-update/PaymentForm-imgSecureTransaction.svg";
const imgTick2 = "/assets/page3-update/PaymentForm-imgTick2.svg";
const imgTick3 = "/assets/page3-update/PaymentForm-imgTick3.svg";

type OnlinePaymentProps = {
  className?: string;
  embedded?: boolean;
  property1?: "Card payment form" | "PayPal payment form";
};

export default function OnlinePayment({ className, embedded = false, property1 = "Card payment form" }: OnlinePaymentProps) {
  const [variant,setVariant]=useState(property1);
  const activeProperty=embedded?variant:property1;
  const isCardPaymentForm = activeProperty === "Card payment form";
  const isPayPalPaymentForm = activeProperty === "PayPal payment form";
  return (
    <div className={className || "u3-9392e156f"} onClick={event=>{if(!embedded)return;const id=(event.target as HTMLElement).closest('[data-node-id]')?.getAttribute('data-node-id');if(id==='2094:1881'||id==='2094:1883'){event.preventDefault();event.stopPropagation();setVariant(id==='2094:1881'?'PayPal payment form':'Card payment form');}}} id={isPayPalPaymentForm ? "node-2094_1878" : "node-2094_1877"}>
      <p className="u3-5755cd77b" id={isPayPalPaymentForm ? "node-2095_488" : "node-2089_610"}>
        {isPayPalPaymentForm ? "Pay with PayPal" : "Pay by card"}
      </p>
      {isCardPaymentForm && (
        <>
          <div className="u3-676181e11" data-node-id="2089:611" data-name="Credit Card — selected">
            <div className="u3-fe94654b7" data-node-id="2089:612" data-name="Credit card">
              <img alt="" className="u3-8faf267d3" src={imgCreditCard} />
            </div>
            <p className="u3-2e430c776" data-node-id="2089:613">
              Credit Card
            </p>
            <div className="u3-2494b0a48" data-node-id="2094:1880" data-name="tick">
              <img alt="" className="u3-8faf267d3" src={imgTick} />
            </div>
          </div>
          <div className="u3-4b502b2cd" data-node-id="2089:616" data-name="PayPal — unselected">
            <div className="u3-6b69cf8f9" data-node-id="2089:617" data-name="Wallet">
              <img alt="" className="u3-8faf267d3" src={imgWallet} />
            </div>
            <p className="u3-c067c86b9" data-node-id="2089:618">
              PayPal
            </p>
            <button className="u3-2fac62f36" aria-label="Pay with PayPal" data-node-id="2094:1881" data-name="tick">
              <img alt="" className="u3-8faf267d3" src={imgTick1} />
            </button>
          </div>
          <div className="u3-1607b7238" data-node-id="2089:620" data-name="Card number">
            <p className="u3-f6e0cf430" data-node-id="2089:621">
              Card number
            </p>
            <div className="u3-fc591a9ab" data-node-id="2089:622" data-name="Card number input">
              <TextField className="u3-d9c0560e5" label="Card number" initial="" placeholder="0000 0000 0000 0000" />
              <div className="u3-fe94654b7" data-node-id="2089:624" data-name="Credit card">
                <img alt="" className="u3-8faf267d3" src={imgCreditCard1} />
              </div>
            </div>
          </div>
          <div className="u3-45b1ee9b4" data-node-id="2089:625" data-name="Expiry and CVC">
            <div className="u3-6de74dd9c" data-node-id="2089:626" data-name="Expiry date">
              <p className="u3-f6e0cf430" data-node-id="2089:627">
                Expiry date
              </p>
              <div className="u3-e6e01a2ad" data-node-id="2089:628" data-name="Expiry date input">
                <TextField className="u3-d9c0560e5" label="Expiry date" initial="" placeholder="MM/YY" />
              </div>
            </div>
            <div className="u3-6de74dd9c" data-node-id="2089:630" data-name="CVC">
              <p className="u3-f6e0cf430" data-node-id="2089:631">
                CVC
              </p>
              <div className="u3-14e517237" data-node-id="2089:632" data-name="CVC input">
                <TextField className="u3-d9c0560e5" label="CVC" initial="" placeholder="123" />
                <div className="u3-b2a182ecf" data-node-id="2089:634" data-name="CVC help">
                  <img alt="" className="u3-8faf267d3" src={imgCvcHelp} />
                </div>
              </div>
            </div>
          </div>
          <div className="u3-1607b7238" data-node-id="2089:635" data-name="Name on card">
            <p className="u3-f6e0cf430" data-node-id="2089:636">
              Name on card
            </p>
            <div className="u3-44001218b" data-node-id="2089:637" data-name="Name on card input">
              <TextField className="u3-d9c0560e5" label="Name on card" initial="" placeholder="e.g. Jane Doe" />
            </div>
          </div>
          <a className="u3-02107bfd8" data-node-id="2089:640" data-name="Pay" href="/order-confirmation">
            <div className="u3-58880c023" data-node-id="2089:641" data-name="Lock">
              <img alt="" className="u3-8faf267d3" src={imgLock} />
            </div>
            <p className="u3-2109c6a9f" data-node-id="2089:642">
              Pay
            </p>
          </a>
          <a className="u3-3d4f42124" data-node-id="2094:1874" data-name="back to checkout" href="/checkout">
            <p className="u3-a967b450f" data-node-id="2094:1876">
              Back to checkout
            </p>
          </a>
          <div className="u3-2e2d9ac27" data-node-id="2089:643" data-name="Payment security note">
            <div className="u3-a4fa506bb" data-node-id="2089:644" data-name="Secure transaction">
              <img alt="" className="u3-8faf267d3" src={imgSecureTransaction} />
            </div>
            <p className="u3-810f3a781" data-node-id="2089:645">
              Secure encrypted transaction
            </p>
          </div>
        </>
      )}
      {isPayPalPaymentForm && (
        <>
          <div className="u3-4b502b2cd" data-node-id="2095:489" data-name="Credit Card — unselected">
            <div className="u3-fe94654b7" data-node-id="2095:490" data-name="Credit card">
              <img alt="" className="u3-8faf267d3" src={imgCreditCard} />
            </div>
            <p className="u3-c067c86b9" data-node-id="2095:491">
              Credit Card
            </p>
            <button className="u3-2fac62f36" aria-label="Pay by card" data-node-id="2094:1883" data-name="tick">
              <img alt="" className="u3-8faf267d3" src={imgTick2} />
            </button>
          </div>
          <div className="u3-676181e11" data-node-id="2095:494" data-name="PayPal — selected">
            <div className="u3-6b69cf8f9" data-node-id="2095:495" data-name="Wallet">
              <img alt="" className="u3-8faf267d3" src={imgWallet} />
            </div>
            <p className="u3-2e430c776" data-node-id="2095:496">
              PayPal
            </p>
            <div className="u3-2494b0a48" data-node-id="2094:1884" data-name="tick">
              <img alt="" className="u3-8faf267d3" src={imgTick3} />
            </div>
          </div>
          <div className="u3-fdceba56c" data-node-id="2095:526" data-name="PayPal redirect information">
            <p className="u3-2b5899d33" data-node-id="2095:527">
              Pay securely with PayPal
            </p>
            <p className="u3-74a9d36fa" data-node-id="2095:528">
              You’ll be redirected to PayPal to log in and approve your payment. Once confirmed, you’ll return to the store.
            </p>
            <p className="u3-2d507234c" data-node-id="2095:529">
              Your card details are never shared with us.
            </p>
          </div>
          <a className="u3-02107bfd8" data-node-id="2095:517" data-name="Continue with PayPal" href="/order-confirmation">
            <div className="u3-58880c023" data-node-id="2095:518" data-name="Lock">
              <img alt="" className="u3-8faf267d3" src={imgLock} />
            </div>
            <p className="u3-2109c6a9f" data-node-id="2095:519">
              Continue with PayPal
            </p>
          </a>
          <a className="u3-3d4f42124" data-node-id="2095:520" data-name="Back to checkout" href="/checkout">
            <p className="u3-a967b450f" data-node-id="2095:521">
              Back to checkout
            </p>
          </a>
          <div className="u3-2e2d9ac27" data-node-id="2095:522" data-name="Payment security note">
            <div className="u3-a4fa506bb" data-node-id="2095:523" data-name="Secure transaction">
              <img alt="" className="u3-8faf267d3" src={imgSecureTransaction} />
            </div>
            <p className="u3-810f3a781" data-node-id="2095:524">
              Secure encrypted transaction
            </p>
          </div>
        </>
      )}
    </div>
  );
}
