const imgProfilePicture = "/assets/account/Profile-imgProfilePicture.png";
const imgUnion = "/assets/account/Profile-imgUnion.svg";
const imgRollerLeft = "/assets/account/Profile-imgRollerLeft.svg";
const imgRollerRight = "/assets/account/Profile-imgRollerRight.svg";

export default function Profile() {
  return (
    <div className="a2-fb583fbe1" data-node-id="2106:628" data-name="profile">
      <div className="a2-0ede95bf4" data-node-id="2106:629" data-name="paper">
        <div className="a2-b7fab0a65" data-node-id="2106:630" data-name="paper" />
        <div className="a2-b34ae9da1" data-node-id="2085:322" data-name="English profile content">
          <div className="a2-7c343d6c5" data-node-id="2085:323" data-name="Page introduction">
            <p className="a2-8b70db29f" data-node-id="2085:325">
              My account
            </p>
          </div>
          <div className="a2-55198790b" data-node-id="2085:328" data-name="Account layout">
            <div className="a2-df8724f96" data-node-id="2085:340" data-name="Account details">
              <div className="a2-76d9045ea" data-node-id="2085:341" data-name="Personal information and account actions">
                <div className="a2-511208b56" data-node-id="2085:342" data-name="Personal information">
                  <div className="a2-438112d33" data-node-id="2085:345" data-name="FULL NAME">
                    <p className="a2-0501eed1e" data-node-id="2085:346">
                      FULL NAME
                    </p>
                    <div className="a2-db3048a9e" data-node-id="2085:347" data-name="FULL NAME value">
                      <p className="a2-5fddb0d9d" data-node-id="2085:348">
                        Nguyễn Văn A
                      </p>
                    </div>
                  </div>
                  <div className="a2-4ca0e740f" data-node-id="2085:349" data-name="EMAIL">
                    <p className="a2-43fde0421" data-node-id="2085:350">
                      EMAIL
                    </p>
                    <div className="a2-75eb7b448" data-node-id="2085:351" data-name="EMAIL value">
                      <p className="a2-5fddb0d9d" data-node-id="2085:352">
                        nguyenvana@example.com
                      </p>
                    </div>
                  </div>
                  <div className="a2-4ca0e740f" data-node-id="2085:353" data-name="PHONE NUMBER">
                    <p className="a2-43fde0421" data-node-id="2085:354">
                      PHONE NUMBER
                    </p>
                    <div className="a2-75eb7b448" data-node-id="2085:355" data-name="PHONE NUMBER value">
                      <p className="a2-5fddb0d9d" data-node-id="2085:356">
                        0901234567
                      </p>
                    </div>
                  </div>
                </div>
                <a className="a2-df4473ef9" data-node-id="2085:357" data-name="Edit information" href="#">
                  <p className="a2-c2eb35900" data-node-id="2085:358">
                    Edit information
                  </p>
                </a>
                <div className="a2-352ebaeb8" data-node-id="2125:418" data-name="profile picture">
                  <img alt="" className="a2-8faf267d3" height="175" src={imgProfilePicture} width="175" />
                </div>
              </div>
              <div className="a2-26c692a52" data-node-id="2085:370" data-name="Default delivery address">
                <div className="a2-d9a850387" data-node-id="2085:371" data-name="Address heading">
                  <p className="a2-5755cd77b" data-node-id="2085:372">
                    Default delivery address
                  </p>
                  <a className="a2-5343f1b00" data-node-id="2085:373" data-name="add address botton" href="#">
                    <div className="a2-2595163ef" data-node-id="2125:290" data-name="Union">
                      <img alt="" className="a2-8faf267d3" src={imgUnion} />
                    </div>
                    <p className="a2-1fd4a4b04" data-node-id="2085:374">
                      Add new address
                    </p>
                  </a>
                </div>
                <div className="a2-ad26b6c32" data-node-id="2085:375" data-name="Saved address">
                  <p className="a2-d452ad70e" data-node-id="2085:377">
                    123 Lê Lợi Street, Bến Thành Ward
                  </p>
                  <p className="a2-d452ad70e" data-node-id="2085:378">
                    District 1, Ho Chi Minh City
                  </p>
                  <p className="a2-d452ad70e" data-node-id="2085:379">
                    Phone: 0901234567
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="a2-3bfb62164" data-node-id="2106:642" data-name="roller-left">
        <div className="a2-c644064a3">
          <img alt="" className="a2-acc3667e9" src={imgRollerLeft} />
        </div>
      </div>
      <div className="a2-9672f8cf6" data-node-id="2106:643" data-name="roller-right">
        <div className="a2-52dff2011">
          <img alt="" className="a2-acc3667e9" src={imgRollerRight} />
        </div>
      </div>
    </div>
  );
}
