import PaymentForm from './PaymentForm';
import { Header } from './Chrome';
const imgGems = "/assets/page3-update/OnlinePaymentPage-imgGems.svg";
const imgLittle = "/assets/page3-update/OnlinePaymentPage-imgLittle.svg";
const imgInstagram = "/assets/page3-update/OnlinePaymentPage-imgInstagram.svg";
const imgProductPic = "/assets/page3-update/OnlinePaymentPage-imgProductPic.png";
const imgProductPic1 = "/assets/page3-update/OnlinePaymentPage-imgProductPic1.png";

function Footer({ className }: { className?: string }) {
  return (
    <div className={className || "u3-525658a63"} data-node-id="166:129" data-name="footer">
      <div className="u3-134dea892" data-node-id="159:2375" data-name="Footer navigation">
        <div className="u3-0e7ffb681" data-node-id="159:2376" data-name="Brand story">
          <div className="u3-f84219cef" data-node-id="2028:555" data-name="little gems">
            <div className="u3-d7e1b5b67" data-node-id="2028:556" data-name="little gems">
              <div className="u3-bb50e6dc1" data-node-id="2028:557" data-name="gems">
                <img alt="" className="u3-8faf267d3" src={imgGems} />
              </div>
              <div className="u3-1f674200e" data-node-id="2028:562" data-name="little">
                <img alt="" className="u3-8faf267d3" src={imgLittle} />
              </div>
            </div>
          </div>
          <p className="u3-606b52cee" data-node-id="159:2378">
            Considered jewelry for a life well adorned. Designed with intention. Treasured for years.
          </p>
          <div className="u3-27f7ef180" data-node-id="159:2379" data-name="Social links">
            <div className="u3-58d29b27c" data-node-id="159:2489" data-name="instagram">
              <img alt="" className="u3-8faf267d3" src={imgInstagram} />
            </div>
          </div>
        </div>
        <div className="u3-bab6b520a" data-node-id="159:2382" data-name="Footer links">
          <p className="u3-e03c6eb41" data-node-id="159:2383">
            THE BOUTIQUE
          </p>
          <p className="u3-eaa832f70" data-node-id="159:2384">
            Necklaces
          </p>
          <p className="u3-eaa832f70" data-node-id="159:2385">
            Bracelets
          </p>
          <p className="u3-eaa832f70" data-node-id="159:2386">
            Earrings
          </p>
          <p className="u3-eaa832f70" data-node-id="159:2387">
            Rings
          </p>
          <p className="u3-eaa832f70" data-node-id="159:2388">{`Charms & more`}</p>
          <p className="u3-eaa832f70" data-node-id="159:2389">
            The archive sale
          </p>
        </div>
        <div className="u3-96709d43d" data-node-id="159:2390" data-name="Footer links">
          <p className="u3-e03c6eb41" data-node-id="159:2391">
            HERE TO HELP
          </p>
          <p className="u3-eaa832f70" data-node-id="159:2392">
            Contact us
          </p>
          <p className="u3-eaa832f70" data-node-id="159:2393">{`Shipping & returns`}</p>
          <p className="u3-eaa832f70" data-node-id="159:2394">
            Care guide
          </p>
          <p className="u3-eaa832f70" data-node-id="159:2395">
            Ring size guide
          </p>
          <p className="u3-eaa832f70" data-node-id="159:2396">
            Our warranty
          </p>
          <p className="u3-eaa832f70" data-node-id="159:2397">
            FAQs
          </p>
        </div>
        <div className="u3-7fcba6e71" data-node-id="159:2398" data-name="Footer links">
          <p className="u3-847b78ecb" data-node-id="159:2399">
            OUR WORLD
          </p>
          <p className="u3-10eb844fc" data-node-id="159:2400">
            The Aurel story
          </p>
          <p className="u3-10eb844fc" data-node-id="159:2401">{`Materials & craft`}</p>
          <p className="u3-10eb844fc" data-node-id="159:2402">
            Gift cards
          </p>
          <p className="u3-10eb844fc" data-node-id="159:2403">
            Visit the atelier
          </p>
          <p className="u3-10eb844fc" data-node-id="159:2404">
            Instagram
          </p>
          <p className="u3-10eb844fc" data-node-id="159:2405">
            Pinterest
          </p>
        </div>
      </div>
      <div className="u3-cc3a63778" data-node-id="159:2406" data-name="Legal and payments">
        <p className="u3-e2812df71" data-node-id="159:2407">
          © 2026 Aurel Atelier. All rights reserved.
        </p>
        <div className="u3-06c4a09a1" data-node-id="159:2408" data-name="Legal links">
          <p className="u3-d452ad70e" data-node-id="159:2409">
            Privacy policy
          </p>
          <p className="u3-d452ad70e" data-node-id="159:2410">
            Terms of service
          </p>
          <p className="u3-d452ad70e" data-node-id="159:2411">
            United States · USD $
          </p>
        </div>
        <div className="u3-bb463e401" data-node-id="159:2412" data-name="Payment methods">
          <p className="u3-41341e488" data-node-id="159:2413">
            VISA
          </p>
          <p className="u3-e2812df71" data-node-id="159:2414">
            Mastercard
          </p>
          <p className="u3-e2812df71" data-node-id="159:2415">
            Apple Pay
          </p>
        </div>
      </div>
    </div>
  );
}

export default function OnlinePaymentMethod() {
  return (
    <div className="u3-fb583fbe1" data-node-id="2087:613" data-name="online payment method">
      <Footer className="u3-9706ac775" />
      <div className="u3-c9e738f12" data-node-id="2089:574" data-name="English card payment content">
        <div className="u3-3d0d3f2ad" data-node-id="2089:575" data-name="Page introduction">
          <p className="u3-cf5053592" data-node-id="2089:577">
            Online payment
          </p>
        </div>
        <div className="u3-05aae88b6" data-node-id="2089:578" data-name="Divider" />
        <div className="u3-6fd4b4265" data-node-id="2089:579" data-name="Order and payment">
          <div className="u3-f0dabe76d" data-node-id="2089:580" data-name="Your order">
            <p className="u3-8d49682f2" data-node-id="2089:581">
              Your order
            </p>
            <div className="u3-80785303d" data-node-id="2089:582" data-name="Divider" />
            <div className="u3-54cf5683b" data-node-id="2094:1843" data-name="Product 1">
              <div className="u3-ce9180c6e" data-node-id="2094:1844" data-name="product pic">
                <img alt="" className="u3-629627208" src={imgProductPic} />
              </div>
              <div className="u3-46d6d9934" data-node-id="2094:1845" data-name="product name">
                <p className="u3-b583c5888" data-node-id="2094:1846">
                  Cháng Qīng
                </p>
              </div>
              <div className="u3-69a41091f" data-node-id="2094:1847" data-name="material">
                <p className="u3-8dd974172" data-node-id="2094:1848">{`Turquoise & pearl bracelet`}</p>
              </div>
              <div className="u3-0b9346678" data-node-id="2094:1849" data-name="Qty">
                <p className="u3-8dd974172" data-node-id="2094:1850">
                  Qty 1
                </p>
              </div>
              <div className="u3-fd2700e25" data-node-id="2094:1851" data-name="price">
                <p className="u3-6b67cf1b1" data-node-id="2094:1852">
                  $68
                </p>
              </div>
              <div className="u3-0a4aa52c4" data-node-id="2094:1853" data-name="mệnh">
                <div className="u3-84217df99" data-node-id="2094:1854" data-name="mệnh" />
                <p className="u3-78842160b" data-node-id="2094:1855">
                  Shuǐ
                </p>
              </div>
              <div className="u3-391f218a9" data-node-id="2094:1856" data-name="classify">
                <p className="u3-c2cace93a" data-node-id="2094:1857">
                  BRACELET
                </p>
              </div>
            </div>
            <div className="u3-54cf5683b" data-node-id="2094:1858" data-name="Product 2">
              <div className="u3-ce9180c6e" data-node-id="2094:1859" data-name="product pic">
                <img alt="" className="u3-629627208" src={imgProductPic1} />
              </div>
              <div className="u3-9bcb7ea86" data-node-id="2094:1860" data-name="product name">
                <p className="u3-5f9b8a24c" data-node-id="2094:1861">
                  Yue Hua Qing
                </p>
              </div>
              <div className="u3-69a41091f" data-node-id="2094:1862" data-name="material">
                <p className="u3-fe4d3fe50" data-node-id="2094:1863">
                  Amber and Turquoise· Adjustable chain
                </p>
              </div>
              <div className="u3-0b9346678" data-node-id="2094:1864" data-name="Qty">
                <p className="u3-8dd974172" data-node-id="2094:1865">
                  Qty 1
                </p>
              </div>
              <div className="u3-5a16f9af7" data-node-id="2094:1866" data-name="price">
                <p className="u3-62d4aa693" data-node-id="2094:1867">
                  $108
                </p>
              </div>
              <div className="u3-874b1652e" data-node-id="2094:1868" data-name="mệnh">
                <div className="u3-f12de7e03" data-node-id="2094:1869" data-name="mệnh" />
                <p className="u3-194bdd522" data-node-id="2094:1870">
                  Tǔ
                </p>
              </div>
              <div className="u3-391f218a9" data-node-id="2094:1871" data-name="classify">
                <p className="u3-9dfff9f08" data-node-id="2094:1872">
                  BRACELET
                </p>
              </div>
            </div>
            <div className="u3-80785303d" data-node-id="2089:595" data-name="Divider" />
            <div className="u3-de55cc4f0" data-node-id="2089:596" data-name="Subtotal">
              <p className="u3-4ea3d680e" data-node-id="2089:597">
                Subtotal
              </p>
              <p className="u3-3016a4c90" data-node-id="2089:598">
                $176
              </p>
            </div>
            <div className="u3-de55cc4f0" data-node-id="2089:599" data-name="Shipping">
              <p className="u3-4ea3d680e" data-node-id="2089:600">
                Shipping
              </p>
              <p className="u3-3016a4c90" data-node-id="2089:601">
                Free
              </p>
            </div>
            <div className="u3-de55cc4f0" data-node-id="2089:602" data-name="Estimated tax">
              <p className="u3-4ea3d680e" data-node-id="2089:603">
                Estimated tax
              </p>
              <p className="u3-3016a4c90" data-node-id="2089:604">
                $14
              </p>
            </div>
            <div className="u3-80785303d" data-node-id="2089:605" data-name="Divider" />
            <div className="u3-dfb1f6b7e" data-node-id="2089:606" data-name="Order total">
              <p className="u3-9b0b321b6" data-node-id="2089:607">
                Total
              </p>
              <p className="u3-96a9e4cca" data-node-id="2089:608">
                $190
              </p>
            </div>
          </div>
        </div>
        <PaymentForm embedded className="u3-1a8cdc753" />
      </div>
      <Header/>
    </div>
  );
}
