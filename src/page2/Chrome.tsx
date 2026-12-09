import { AccountHeader } from '../account/AccountHeader';
const imgSearching = "/assets/page2/130-94-imgSearching.svg";
const imgShoppingBag = "/assets/page2/130-94-imgShoppingBag.svg";
const imgLoginbutton = "/assets/page2/130-94-imgLoginbutton.svg";
const imgLittleGems = "/assets/page2/130-94-imgLittleGems.svg";
const imgInstagram = "/assets/page2/130-94-imgInstagram.svg";
export function Header({ className }: { className?: string }) {
  return <AccountHeader className={className}/>;
}

export function Footer({ className }: { className?: string }) {
  return (
    <div className={className || "fg-525658a635"} data-node-id="166:129" data-name="footer">
      <div className="fg-134dea892a" data-node-id="159:2375" data-name="Footer navigation">
        <div className="fg-0e7ffb6815" data-node-id="159:2376" data-name="Brand story">
          <div className="page2-footer-logo" aria-label="Little Gems">
            <img className="page2-footer-gems" src="/assets/page3/CartPage-imgGems.svg" alt="" />
            <img className="page2-footer-little" src="/assets/page3/CartPage-imgLittle.svg" alt="" />
          </div>
          <p className="fg-606b52cee5" data-node-id="159:2378">
            Considered jewelry for a life well adorned. Designed with intention. Treasured for years.
          </p>
          <div className="fg-27f7ef1801" data-node-id="159:2379" data-name="Social links">
            <div className="fg-58d29b27c0" data-node-id="159:2489" data-name="instagram">
              <img alt="" className="fg-8faf267d30" src={imgInstagram} />
            </div>
          </div>
        </div>
        <div className="fg-bab6b520a7" data-node-id="159:2382" data-name="Footer links">
          <p className="fg-e03c6eb41d" data-node-id="159:2383">
            THE BOUTIQUE
          </p>
          <p className="fg-eaa832f705" data-node-id="159:2384">
            Necklaces
          </p>
          <p className="fg-eaa832f705" data-node-id="159:2385">
            Bracelets
          </p>
          <p className="fg-eaa832f705" data-node-id="159:2386">
            Earrings
          </p>
          <p className="fg-eaa832f705" data-node-id="159:2387">
            Rings
          </p>
          <p className="fg-eaa832f705" data-node-id="159:2388">{`Charms & more`}</p>
          <p className="fg-eaa832f705" data-node-id="159:2389">
            The archive sale
          </p>
        </div>
        <div className="fg-96709d43d6" data-node-id="159:2390" data-name="Footer links">
          <p className="fg-e03c6eb41d" data-node-id="159:2391">
            HERE TO HELP
          </p>
          <p className="fg-eaa832f705" data-node-id="159:2392">
            Contact us
          </p>
          <p className="fg-eaa832f705" data-node-id="159:2393">{`Shipping & returns`}</p>
          <p className="fg-eaa832f705" data-node-id="159:2394">
            Care guide
          </p>
          <p className="fg-eaa832f705" data-node-id="159:2395">
            Ring size guide
          </p>
          <p className="fg-eaa832f705" data-node-id="159:2396">
            Our warranty
          </p>
          <p className="fg-eaa832f705" data-node-id="159:2397">
            FAQs
          </p>
        </div>
        <div className="fg-7fcba6e711" data-node-id="159:2398" data-name="Footer links">
          <p className="fg-847b78ecb5" data-node-id="159:2399">
            OUR WORLD
          </p>
          <p className="fg-10eb844fc9" data-node-id="159:2400">
            The Aurel story
          </p>
          <p className="fg-10eb844fc9" data-node-id="159:2401">{`Materials & craft`}</p>
          <p className="fg-10eb844fc9" data-node-id="159:2402">
            Gift cards
          </p>
          <p className="fg-10eb844fc9" data-node-id="159:2403">
            Visit the atelier
          </p>
          <p className="fg-10eb844fc9" data-node-id="159:2404">
            Instagram
          </p>
          <p className="fg-10eb844fc9" data-node-id="159:2405">
            Pinterest
          </p>
        </div>
      </div>
      <div className="fg-cc3a63778b" data-node-id="159:2406" data-name="Legal and payments">
        <p className="fg-e2812df712" data-node-id="159:2407">
          © 2026 Aurel Atelier. All rights reserved.
        </p>
        <div className="fg-06c4a09a1b" data-node-id="159:2408" data-name="Legal links">
          <p className="fg-d452ad70ec" data-node-id="159:2409">
            Privacy policy
          </p>
          <p className="fg-d452ad70ec" data-node-id="159:2410">
            Terms of service
          </p>
          <p className="fg-d452ad70ec" data-node-id="159:2411">
            Việt Nam · VND ₫
          </p>
        </div>
        <div className="fg-bb463e401a" data-node-id="159:2412" data-name="Payment methods">
          <p className="fg-41341e488d" data-node-id="159:2413">
            Thanh toán khi nhận hàng
          </p>
          <p className="fg-e2812df712" data-node-id="159:2414">
            COD
          </p>
          <p className="fg-e2812df712" data-node-id="159:2415">

          </p>
        </div>
      </div>
    </div>
  );
}

