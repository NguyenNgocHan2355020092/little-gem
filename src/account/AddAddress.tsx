import { useState } from 'react';
const imgDropdownChevron = "/assets/account/AddAddress-imgDropdownChevron.svg";
const imgTick = "/assets/account/AddAddress-imgTick.svg";
const imgRollerLeft = "/assets/account/AddAddress-imgRollerLeft.svg";
const imgRollerRight = "/assets/account/AddAddress-imgRollerRight.svg";

export default function AddAddress() {
 const [checked,setChecked]=useState(true);
  return (
    <div className="a2-fb583fbe1" data-node-id="2125:291" data-name="add address">
      <div className="a2-0ede95bf4" data-node-id="2125:292" data-name="paper">
        <div className="a2-b7fab0a65" data-node-id="2125:293" data-name="paper" />
        <div className="a2-a12e028f2" data-node-id="2125:294" data-name="English change address content">
          <div className="a2-d7c08dc58" data-node-id="2125:295" data-name="Page introduction">
            <p className="a2-d14708213" data-node-id="2125:296">
              New address
            </p>
          </div>
          <div className="a2-eea840640" data-node-id="2125:307" data-name="Address information section">
            <div className="a2-2fef8e361" data-node-id="2125:308" data-name="Address form">
              <div className="a2-84e0972ad" data-node-id="2125:309" data-name="Street address">
                <p className="a2-bff1b79ec" data-node-id="2125:310">
                  STREET ADDRESS
                </p>
                <div className="a2-95023d326" data-node-id="2125:311" data-name="Street address input">
                  <input className="a2-a6e0b5ce5" data-node-id="2125:312" aria-label="Street address" defaultValue="123 Le Loi Street, Ben Thanh Ward" />
                </div>
              </div>
              <div className="a2-16b386b64" data-node-id="2125:313" data-name="City and district">
                <div className="a2-c5e3b64b6" data-node-id="2125:314" data-name="City">
                  <p className="a2-810f3a781" data-node-id="2125:315">
                    CITY
                  </p>
                  <div className="a2-560e1711e" data-node-id="2125:316" data-name="City dropdown">
                    <input className="a2-23301a7c7" data-node-id="2125:317" aria-label="City" defaultValue="Ho Chi Minh City" />
                    <div className="a2-824dea27b" data-node-id="2125:318" data-name="Dropdown chevron">
                      <div className="a2-f7f8479f9">
                        <img alt="" className="a2-acc3667e9" src={imgDropdownChevron} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="a2-c5e3b64b6" data-node-id="2125:319" data-name="District">
                  <p className="a2-bff1b79ec" data-node-id="2125:320">
                    DISTRICT
                  </p>
                  <div className="a2-560e1711e" data-node-id="2125:321" data-name="District dropdown">
                    <input className="a2-d7d9692a3" data-node-id="2125:322" aria-label="District" defaultValue="District 1" />
                    <div className="a2-824dea27b" data-node-id="2125:323" data-name="Dropdown chevron">
                      <div className="a2-f7f8479f9">
                        <img alt="" className="a2-acc3667e9" src={imgDropdownChevron} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="a2-bb0223d21" data-node-id="2125:324" data-name="Default address — checked">
                <div className="a2-405f9fa30" data-node-id="2125:325" data-name="Checked checkbox">
                  <button className="a2-c2caf8072" data-node-id="2125:378" data-name="tick" role="checkbox" aria-label="Set as default address" aria-checked={checked} onClick={()=>setChecked(value=>!value)}>
                    <img alt="" className="a2-8faf267d3" src={checked ? imgTick : "/assets/figma/checkbox-empty.svg"} />
                  </button>
                </div>
                <p className="a2-9bc371529" data-node-id="2125:327">
                  Set as default address
                </p>
              </div>
              <div className="a2-ef1abe814" data-node-id="2125:328" data-name="Save or cancel">
                <a className="a2-4f8875d10" data-node-id="2125:329" data-name="add address" href="#">
                  <p className="a2-ddd7ea9df" data-node-id="2125:330">
                    Add new address
                  </p>
                </a>
                <a className="a2-aa9d8bf73" data-node-id="2125:331" data-name="Cancel" href="#">
                  <p className="a2-875e18ca7" data-node-id="2125:332">
                    Cancel
                  </p>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="a2-3bfb62164" data-node-id="2125:333" data-name="roller-left">
        <div className="a2-c644064a3">
          <img alt="" className="a2-acc3667e9" src={imgRollerLeft} />
        </div>
      </div>
      <div className="a2-9672f8cf6" data-node-id="2125:334" data-name="roller-right">
        <div className="a2-52dff2011">
          <img alt="" className="a2-acc3667e9" src={imgRollerRight} />
        </div>
      </div>
    </div>
  );
}
