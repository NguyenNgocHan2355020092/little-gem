import { AccountHeader } from '../account/AccountHeader';
const imgGems = "/assets/page3/CartPage-imgGems.svg";
const imgLittle = "/assets/page3/CartPage-imgLittle.svg";
const imgInstagram = "/assets/page3/CartPage-imgInstagram.svg";
const imgChangQingProductPhotograph = "/assets/page3/CartPage-imgChangQingProductPhotograph.png";
const imgChangQingProductPhotograph1 = "/assets/page3/CartPage-imgChangQingProductPhotograph1.png";
const imgTick = "/assets/page3/CartPage-imgTick.svg";
const imgSearching = "/assets/page3/CartPage-imgSearching.svg";
const imgShoppingBag = "/assets/page3/CartPage-imgShoppingBag.svg";
const imgLoginbutton = "/assets/page3/CartPage-imgLoginbutton.svg";
export function Footer({ className, live = false }: { className?: string; live?: boolean }) {
  return (
    <div className={className || "p3-525658a635"} data-node-id="166:129" data-name="footer">
      <div className="p3-134dea892a" data-node-id="159:2375" data-name="Footer navigation">
        <div className="p3-0e7ffb6815" data-node-id="159:2376" data-name="Brand story">
          <div className="p3-f84219cefa" data-node-id="2028:555" data-name="little gems">
            <div className="p3-d7e1b5b67c" data-node-id="2028:556" data-name="little gems">
              <div className="p3-bb50e6dc1d" data-node-id="2028:557" data-name="gems">
                <img alt="" className="p3-8faf267d30" src={imgGems} />
              </div>
              <div className="p3-1f674200e1" data-node-id="2028:562" data-name="little">
                <img alt="" className="p3-8faf267d30" src={imgLittle} />
              </div>
            </div>
          </div>
          <p className="p3-606b52cee5" data-node-id="159:2378">
            Considered jewelry for a life well adorned. Designed with intention. Treasured for years.
          </p>
          <div className="p3-27f7ef1801" data-node-id="159:2379" data-name="Social links">
            <div className="p3-58d29b27c0" data-node-id="159:2489" data-name="instagram">
              <img alt="" className="p3-8faf267d30" src={imgInstagram} />
            </div>
          </div>
        </div>
        <div className="p3-bab6b520a7" data-node-id="159:2382" data-name="Footer links">
          <p className="p3-e03c6eb41d" data-node-id="159:2383">
            THE BOUTIQUE
          </p>
          <p className="p3-eaa832f705" data-node-id="159:2384">
            Necklaces
          </p>
          <p className="p3-eaa832f705" data-node-id="159:2385">
            Bracelets
          </p>
          <p className="p3-eaa832f705" data-node-id="159:2386">
            Earrings
          </p>
          <p className="p3-eaa832f705" data-node-id="159:2387">
            Rings
          </p>
          <p className="p3-eaa832f705" data-node-id="159:2388">{`Charms & more`}</p>
          <p className="p3-eaa832f705" data-node-id="159:2389">
            The archive sale
          </p>
        </div>
        <div className="p3-96709d43d6" data-node-id="159:2390" data-name="Footer links">
          <p className="p3-e03c6eb41d" data-node-id="159:2391">
            HERE TO HELP
          </p>
          <p className="p3-eaa832f705" data-node-id="159:2392">
            Contact us
          </p>
          <p className="p3-eaa832f705" data-node-id="159:2393">{`Shipping & returns`}</p>
          <p className="p3-eaa832f705" data-node-id="159:2394">
            Care guide
          </p>
          <p className="p3-eaa832f705" data-node-id="159:2395">
            Ring size guide
          </p>
          <p className="p3-eaa832f705" data-node-id="159:2396">
            Our warranty
          </p>
          <p className="p3-eaa832f705" data-node-id="159:2397">
            FAQs
          </p>
        </div>
        <div className="p3-7fcba6e711" data-node-id="159:2398" data-name="Footer links">
          <p className="p3-847b78ecb5" data-node-id="159:2399">
            OUR WORLD
          </p>
          <p className="p3-10eb844fc9" data-node-id="159:2400">
            The Aurel story
          </p>
          <p className="p3-10eb844fc9" data-node-id="159:2401">{`Materials & craft`}</p>
          <p className="p3-10eb844fc9" data-node-id="159:2402">
            Gift cards
          </p>
          <p className="p3-10eb844fc9" data-node-id="159:2403">
            Visit the atelier
          </p>
          <p className="p3-10eb844fc9" data-node-id="159:2404">
            Instagram
          </p>
          <p className="p3-10eb844fc9" data-node-id="159:2405">
            Pinterest
          </p>
        </div>
      </div>
      <div className="p3-cc3a63778b" data-node-id="159:2406" data-name="Legal and payments">
        <p className="p3-e2812df712" data-node-id="159:2407">
          © 2026 Aurel Atelier. All rights reserved.
        </p>
        <div className="p3-06c4a09a1b" data-node-id="159:2408" data-name="Legal links">
          <p className="p3-d452ad70ec" data-node-id="159:2409">
            Privacy policy
          </p>
          <p className="p3-d452ad70ec" data-node-id="159:2410">
            Terms of service
          </p>
          <p className="p3-d452ad70ec" data-node-id="159:2411">
            {live ? "Việt Nam · VND ₫" : "United States · USD $"}
          </p>
        </div>
        <div className="p3-bb463e401a" data-node-id="159:2412" data-name="Payment methods">
          <p className="p3-41341e488d" data-node-id="159:2413">
            {live ? "COD" : "VISA"}
          </p>
          <p className="p3-e2812df712" data-node-id="159:2414">
            {live ? "Thanh toán khi nhận hàng" : "Mastercard"}
          </p>
          <p className="p3-e2812df712" data-node-id="159:2415">
            {live ? "" : "Apple Pay"}
          </p>
        </div>
      </div>
    </div>
  );
}


export function Header(){ return <AccountHeader bagCount={2}/>; }
