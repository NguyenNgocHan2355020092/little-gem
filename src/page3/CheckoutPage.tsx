import { useSelection } from './PrototypeState';
import { TextField } from './TextField';
import { Header } from './Chrome';
const imgProductPic = "/assets/page3-update/CheckoutPage-imgProductPic.png";
const imgProductPic1 = "/assets/page3-update/CheckoutPage-imgProductPic1.png";
const imgGems = "/assets/page3-update/CheckoutPage-imgGems.svg";
const imgLittle = "/assets/page3-update/CheckoutPage-imgLittle.svg";
const imgInstagram = "/assets/page3-update/CheckoutPage-imgInstagram.svg";
const imgRadioOutline = "/assets/page3-update/CheckoutPage-imgRadioOutline.svg";
const imgSelected = "/assets/page3-update/CheckoutPage-imgSelected.svg";
const imgSelected1 = "/assets/page3-update/CheckoutPage-imgSelected1.svg";

export default function Checkout() {
const {selection}=useSelection();
  return (
    <div className="u3-fb583fbe1" data-node-id="2038:948" data-name="checkout">
      <div className="u3-29c71b7ae" data-node-id="2038:949" data-name="footer">
        <div className="u3-134dea892" data-node-id="I2038:949;159:2375" data-name="Footer navigation">
          <div className="u3-0e7ffb681" data-node-id="I2038:949;159:2376" data-name="Brand story">
            <div className="u3-f84219cef" data-node-id="I2038:949;2028:555" data-name="little gems">
              <div className="u3-d7e1b5b67" data-node-id="I2038:949;2028:556" data-name="little gems">
                <div className="u3-bb50e6dc1" data-node-id="I2038:949;2028:557" data-name="gems">
                  <img alt="" className="u3-8faf267d3" src={imgGems} />
                </div>
                <div className="u3-1f674200e" data-node-id="I2038:949;2028:562" data-name="little">
                  <img alt="" className="u3-8faf267d3" src={imgLittle} />
                </div>
              </div>
            </div>
            <p className="u3-606b52cee" data-node-id="I2038:949;159:2378">
              Considered jewelry for a life well adorned. Designed with intention. Treasured for years.
            </p>
            <div className="u3-27f7ef180" data-node-id="I2038:949;159:2379" data-name="Social links">
              <div className="u3-58d29b27c" data-node-id="I2038:949;159:2489" data-name="instagram">
                <img alt="" className="u3-8faf267d3" src={imgInstagram} />
              </div>
            </div>
          </div>
          <div className="u3-bab6b520a" data-node-id="I2038:949;159:2382" data-name="Footer links">
            <p className="u3-e03c6eb41" data-node-id="I2038:949;159:2383">
              THE BOUTIQUE
            </p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2384">
              Necklaces
            </p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2385">
              Bracelets
            </p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2386">
              Earrings
            </p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2387">
              Rings
            </p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2388">{`Charms & more`}</p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2389">
              The archive sale
            </p>
          </div>
          <div className="u3-96709d43d" data-node-id="I2038:949;159:2390" data-name="Footer links">
            <p className="u3-e03c6eb41" data-node-id="I2038:949;159:2391">
              HERE TO HELP
            </p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2392">
              Contact us
            </p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2393">{`Shipping & returns`}</p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2394">
              Care guide
            </p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2395">
              Ring size guide
            </p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2396">
              Our warranty
            </p>
            <p className="u3-eaa832f70" data-node-id="I2038:949;159:2397">
              FAQs
            </p>
          </div>
          <div className="u3-7fcba6e71" data-node-id="I2038:949;159:2398" data-name="Footer links">
            <p className="u3-847b78ecb" data-node-id="I2038:949;159:2399">
              OUR WORLD
            </p>
            <p className="u3-10eb844fc" data-node-id="I2038:949;159:2400">
              The Aurel story
            </p>
            <p className="u3-10eb844fc" data-node-id="I2038:949;159:2401">{`Materials & craft`}</p>
            <p className="u3-10eb844fc" data-node-id="I2038:949;159:2402">
              Gift cards
            </p>
            <p className="u3-10eb844fc" data-node-id="I2038:949;159:2403">
              Visit the atelier
            </p>
            <p className="u3-10eb844fc" data-node-id="I2038:949;159:2404">
              Instagram
            </p>
            <p className="u3-10eb844fc" data-node-id="I2038:949;159:2405">
              Pinterest
            </p>
          </div>
        </div>
        <div className="u3-cc3a63778" data-node-id="I2038:949;159:2406" data-name="Legal and payments">
          <p className="u3-e2812df71" data-node-id="I2038:949;159:2407">
            © 2026 Aurel Atelier. All rights reserved.
          </p>
          <div className="u3-06c4a09a1" data-node-id="I2038:949;159:2408" data-name="Legal links">
            <p className="u3-d452ad70e" data-node-id="I2038:949;159:2409">
              Privacy policy
            </p>
            <p className="u3-d452ad70e" data-node-id="I2038:949;159:2410">
              Terms of service
            </p>
            <p className="u3-d452ad70e" data-node-id="I2038:949;159:2411">
              United States · USD $
            </p>
          </div>
          <div className="u3-bb463e401" data-node-id="I2038:949;159:2412" data-name="Payment methods">
            <p className="u3-41341e488" data-node-id="I2038:949;159:2413">
              VISA
            </p>
            <p className="u3-e2812df71" data-node-id="I2038:949;159:2414">
              Mastercard
            </p>
            <p className="u3-e2812df71" data-node-id="I2038:949;159:2415">
              Apple Pay
            </p>
          </div>
        </div>
      </div>
      <div className="u3-2362f428a" data-node-id="2043:672" data-name="Checkout content">
        <p className="u3-df7f701c2" data-node-id="2043:674">
          A little closer to yours.
        </p>
        <div className="u3-7a733c97b" data-node-id="2043:678" data-name="Divider" />
        <div className="u3-71c83f83a" data-node-id="2043:679" data-name="Customer and delivery information">
          <p className="u3-ba7438048" data-node-id="2043:680">
            01
          </p>
          <p className="u3-a0917470b" data-node-id="2043:681">
            Customer information
          </p>
          <p className="u3-1cc274b29" data-node-id="2043:682">
            Saved account details — review before you confirm.
          </p>
          <p className="u3-18a79f1a1" data-node-id="2043:683">
            Full name
          </p>
          <div className="u3-28efa760f" data-node-id="2043:684" data-name="Full name input">
            <TextField className="u3-84f9ac34a" label="Full name" initial="Alex Morgan" />
          </div>
          <p className="u3-b91987b2c" data-node-id="2043:686">
            Phone number
          </p>
          <div className="u3-991254fd7" data-node-id="2043:687" data-name="Phone number input">
            <TextField className="u3-84f9ac34a" label="Phone number" initial="+1 (415) 555-0128" />
          </div>
          <p className="u3-57c54c627" data-node-id="2043:689">
            Delivery address
          </p>
          <div className="u3-9658308d6" data-node-id="2043:690" data-name="Delivery address input">
            <TextField className="u3-dd4ff0428 checkout-address" label="Delivery address" initial={"128 Willow Street, Apt 4B\nSan Francisco, CA 94107, United States"} multiline />
          </div>
          <div className="u3-b8241bdba" data-node-id="2043:692" data-name="Divider" />
          <p className="u3-1344a7e31" data-node-id="2043:693">
            02
          </p>
          <p className="u3-9487fd239" data-node-id="2043:694">
            Delivery method
          </p>
          <p className="u3-10ff352fd" data-node-id="2043:695">
            Choose the journey that works for you.
          </p>
          <button className="u3-0b0c8500f" data-node-id="2043:705" data-name="Standard delivery">
            <div className="u3-10861d68f" data-node-id="2043:706" data-name="Selected background" />
            <div className="u3-7fefe3ed5" data-node-id="2043:707" data-name="Radio outline">
              <img alt="" className="u3-8faf267d3" src={imgRadioOutline} />
            </div>
            <div className="u3-0a77b797d" data-node-id="2043:708" data-name="Selected">
              <img alt="" className="u3-8faf267d3" src={imgSelected} />
            </div>
            <p className="u3-c181e90ed" data-node-id="2043:709">
              Standard delivery
            </p>
            <p className="u3-16da2c1b9" data-node-id="2043:710">
              Arrives in 3–5 business days
            </p>
            <p className="u3-db3ac98eb" data-node-id="2043:711">
              Free
            </p>
          </button>
          <button className="u3-d06c4f557" data-node-id="2043:712" data-name="Express delivery"><div className="u3-10861d68f" data-name="Selected background" />
            <div className="u3-7fefe3ed5" data-name="Radio outline">
              <img alt="" className="u3-8faf267d3" src={imgRadioOutline} />
            </div><div className="u3-0a77b797d" data-name="Selected">
              <img alt="" className="u3-8faf267d3" src={imgSelected} />
            </div>
            <div className="u3-7fefe3ed5" data-node-id="2043:714" data-name="Radio outline">
              <img alt="" className="u3-8faf267d3" src={imgRadioOutline} />
            </div>
            <p className="u3-c181e90ed" data-node-id="2043:716">
              Express delivery
            </p>
            <p className="u3-16da2c1b9" data-node-id="2043:717">
              Arrives in 1–2 business days
            </p>
            <p className="u3-30697d838" data-node-id="2043:718">
              $12
            </p>
          </button>
          <div className="u3-e8cac3f9b" data-node-id="2043:719" data-name="Divider" />
          <p className="u3-dcf2d2166" data-node-id="2043:720">
            03
          </p>
          <p className="u3-845bb6590" data-node-id="2043:721">
            Payment method
          </p>
          <button className="u3-be8ee43ee" data-node-id="2043:722" data-name="Credit / debit card">
            <div className="u3-10861d68f" data-node-id="2043:723" data-name="Selected background" />
            <div className="u3-7fefe3ed5" data-node-id="2043:724" data-name="Radio outline">
              <img alt="" className="u3-8faf267d3" src={imgRadioOutline} />
            </div>
            <div className="u3-0a77b797d" data-node-id="2043:725" data-name="Selected">
              <img alt="" className="u3-8faf267d3" src={imgSelected1} />
            </div>
            <p className="u3-c181e90ed" data-node-id="2043:726">
              Card/Paypal
            </p>
            <p className="u3-16da2c1b9" data-node-id="2043:727">
              Visa, Mastercard, Paypal
            </p>
          </button>
          <button className="u3-587adc5c9" data-node-id="2043:728" data-name="Cash on delivery"><div className="u3-10861d68f" data-name="Selected background" />
            <div className="u3-7fefe3ed5" data-name="Radio outline">
              <img alt="" className="u3-8faf267d3" src={imgRadioOutline} />
            </div><div className="u3-0a77b797d" data-name="Selected">
              <img alt="" className="u3-8faf267d3" src={imgSelected1} />
            </div>
            <div className="u3-7fefe3ed5" data-node-id="2043:730" data-name="Radio outline">
              <img alt="" className="u3-8faf267d3" src={imgRadioOutline} />
            </div>
            <p className="u3-c181e90ed" data-node-id="2043:732">
              Cash on delivery
            </p>
            <p className="u3-16da2c1b9" data-node-id="2043:733">
              Pay when your order arrives
            </p>
          </button>
        </div>
        <div className="u3-41a693944" data-node-id="2043:736" data-name="Order summary">
          <p className="u3-5948543f6" data-node-id="2043:737">
            Your little gems
          </p>
          <p className="u3-e90079409" data-node-id="2043:738">{`ORDER SUMMARY  /  2 ITEMS`}</p>
          <div className="u3-6f94b7e6e" data-node-id="2043:739" data-name="Divider" />
          <div className="u3-bfabd0711" data-node-id="2043:740" data-name="Product 1">
            <div className="u3-ce9180c6e" data-node-id="2043:741" data-name="product pic">
              <img alt="" className="u3-629627208" src={imgProductPic} />
            </div>
            <div className="u3-46d6d9934" data-node-id="2093:1546" data-name="product name">
              <p className="u3-b583c5888" data-node-id="2043:742">
                Cháng Qīng
              </p>
            </div>
            <div className="u3-69a41091f" data-node-id="2093:1549" data-name="material">
              <p className="u3-8dd974172" data-node-id="2043:743">{`Turquoise & pearl bracelet`}</p>
            </div>
            <div className="u3-0b9346678" data-node-id="2093:1547" data-name="Qty">
              <p className="u3-8dd974172" data-node-id="2043:744">
                Qty 1
              </p>
            </div>
            <div className="u3-fd2700e25" data-node-id="2093:1548" data-name="price">
              <p className="u3-6b67cf1b1" data-node-id="2043:745">
                $68
              </p>
            </div>
            <div className="u3-0a4aa52c4" data-node-id="2093:1564" data-name="mệnh">
              <div className="u3-84217df99" data-node-id="2093:1565" data-name="mệnh" />
              <p className="u3-78842160b" data-node-id="2093:1566">
                Shuǐ
              </p>
            </div>
            <div className="u3-391f218a9" data-node-id="2093:1741" data-name="classify">
              <p className="u3-c2cace93a" data-node-id="2093:1742">
                BRACELET
              </p>
            </div>
          </div>
          <div className="u3-a8022017a" data-node-id="2093:1550" data-name="Product 2">
            <div className="u3-ce9180c6e" data-node-id="2093:1551" data-name="product pic">
              <img alt="" className="u3-629627208" src={imgProductPic1} />
            </div>
            <div className="u3-9bcb7ea86" data-node-id="2093:1552" data-name="product name">
              <p className="u3-5f9b8a24c" data-node-id="2093:1553">
                Yue Hua Qing
              </p>
            </div>
            <div className="u3-69a41091f" data-node-id="2093:1554" data-name="material">
              <p className="u3-fe4d3fe50" data-node-id="2093:1555">
                Amber and Turquoise· Adjustable chain
              </p>
            </div>
            <div className="u3-0b9346678" data-node-id="2093:1556" data-name="Qty">
              <p className="u3-8dd974172" data-node-id="2093:1557">
                Qty 1
              </p>
            </div>
            <div className="u3-5a16f9af7" data-node-id="2093:1558" data-name="price">
              <p className="u3-62d4aa693" data-node-id="2093:1559">
                $108
              </p>
            </div>
            <div className="u3-874b1652e" data-node-id="2093:1560" data-name="mệnh">
              <div className="u3-f12de7e03" data-node-id="2093:1561" data-name="mệnh" />
              <p className="u3-194bdd522" data-node-id="2093:1562">
                Tǔ
              </p>
            </div>
            <div className="u3-391f218a9" data-node-id="2093:1744" data-name="classify">
              <p className="u3-9dfff9f08" data-node-id="2093:1745">
                BRACELET
              </p>
            </div>
          </div>
          <div className="u3-a5112d77e" data-node-id="2043:752" data-name="Divider" />
          <div className="u3-7c048ce19" data-node-id="2094:1748" data-name="Subtotal">
            <p className="u3-7efd0ad7c" data-node-id="2043:753">
              Subtotal
            </p>
            <p className="u3-99771bc4e" data-node-id="2043:754">
              $176
            </p>
          </div>
          <div className="u3-810a5ea66" data-node-id="2094:1749" data-name="Delivery">
            <p className="u3-05f4cfc96" data-node-id="2043:755">
              Delivery
            </p>
            <p className="u3-b41621b99" data-node-id="2043:756">
              Free
            </p>
          </div>
          <p className="u3-f9b65364c" data-node-id="2043:757">
            Taxes included. No surprises at the door.
          </p>
          <div className="u3-d6216285d" data-node-id="2043:758" data-name="Divider" />
          <div className="u3-d317a6f00" data-node-id="2094:1747" data-name="total price">
            <p className="u3-82d8aa428" data-node-id="2043:761">
              $
            </p>
            <p className="u3-99e3b679c" data-node-id="2043:762">
              176
            </p>
            <p className="u3-bbaea55e6" data-node-id="2043:759">
              Total
            </p>
          </div>
          <a className="u3-c28512b56" data-node-id="2043:763" data-name="Confirm purchase" href={selection.payment === "cash" ? "/order-confirmation" : "/payment"}>
            <p className="u3-3a95050e2" data-node-id="2043:764">
              Confirm purchase
            </p>
          </a>
          <a className="u3-a66e6927d" data-node-id="2043:765" data-name="Back to cart" href="/cart">
            <p className="u3-cb2db93b3" data-node-id="2043:766">
              Back to cart
            </p>
          </a>
        </div>
      </div>
      <Header/>
    </div>
  );
}
