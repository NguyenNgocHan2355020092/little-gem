import type { CustomerProfile } from "../commerce/api";
const imgProfilePicture = "/assets/account/Profile-imgProfilePicture.png";
const imgUnion = "/assets/account/Profile-imgUnion.svg";
const imgRollerLeft = "/assets/account/Profile-imgRollerLeft.svg";
const imgRollerRight = "/assets/account/Profile-imgRollerRight.svg";

export default function Profile({ profile, busy, onLogout }: { profile?: CustomerProfile; busy?: boolean; onLogout?: () => void }) {
  return (
    <div className="a2-fb583fbe1" data-node-id="2106:628" data-name="profile">
      <div className="a2-0ede95bf4" data-node-id="2106:629" data-name="paper">
        <div className="a2-b7fab0a65" data-node-id="2106:630" data-name="paper" />
        <div className="a2-b34ae9da1" data-node-id="2085:322" data-name="English profile content">
          <div className="a2-7c343d6c5" data-node-id="2085:323" data-name="Page introduction">
            <h1 className="a2-8b70db29f" data-node-id="2085:325">
              Tài khoản của tôi
            </h1>
          </div>
          <div className="a2-55198790b" data-node-id="2085:328" data-name="Account layout">
            <div className="a2-df8724f96" data-node-id="2085:340" data-name="Account details">
              <div className="a2-76d9045ea" data-node-id="2085:341" data-name="Personal information and account actions">
                <div className="a2-511208b56" data-node-id="2085:342" data-name="Personal information">
                  <div className="a2-438112d33" data-node-id="2085:345" data-name="FULL NAME">
                    <p className="a2-0501eed1e" data-node-id="2085:346">
                      HỌ VÀ TÊN
                    </p>
                    <div className="a2-db3048a9e" data-node-id="2085:347" data-name="FULL NAME value">
                      <p className="a2-5fddb0d9d" data-node-id="2085:348">
                        {profile?.name ?? "Nguyễn Văn A"}
                      </p>
                    </div>
                  </div>
                  <div className="a2-4ca0e740f" data-node-id="2085:349" data-name="EMAIL">
                    <p className="a2-43fde0421" data-node-id="2085:350">
                      EMAIL
                    </p>
                    <div className="a2-75eb7b448" data-node-id="2085:351" data-name="EMAIL value">
                      <p className="a2-5fddb0d9d" data-node-id="2085:352">
                        {profile?.email ?? "nguyenvana@example.com"}
                      </p>
                    </div>
                  </div>
                  <div className="a2-4ca0e740f" data-node-id="2085:353" data-name="PHONE NUMBER">
                    <p className="a2-43fde0421" data-node-id="2085:354">
                      SỐ ĐIỆN THOẠI
                    </p>
                    <div className="a2-75eb7b448" data-node-id="2085:355" data-name="PHONE NUMBER value">
                      <p className="a2-5fddb0d9d" data-node-id="2085:356">
                        {profile ? profile.phone || "—" : "0901234567"}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="profile-actions"><a className="a2-df4473ef9" data-node-id="2085:357" data-name="Edit information" href="/account/edit">
                  <p className="a2-c2eb35900" data-node-id="2085:358">
                    Chỉnh sửa thông tin
                  </p>
                </a>
                <a className="profile-password" href="/account/password">Đổi mật khẩu</a></div>
                <div className="a2-352ebaeb8" data-node-id="2125:418" data-name="profile picture">
                  <img alt="" className="a2-8faf267d3" height="175" src={profile?.avatarUrl || imgProfilePicture} width="175" />
                </div>
              </div>
              <div className="a2-26c692a52" data-node-id="2085:370" data-name="Default delivery address">
                <div className="a2-d9a850387" data-node-id="2085:371" data-name="Address heading">
                  <p className="a2-5755cd77b" data-node-id="2085:372">
                    Địa chỉ giao hàng
                  </p>
                  <a className="a2-5343f1b00" data-node-id="2085:373" data-name="add address botton" href="/account/address">
                    <div className="a2-2595163ef" data-node-id="2125:290" data-name="Union">
                      <img alt="" className="a2-8faf267d3" src={imgUnion} />
                    </div>
                    <p className="a2-1fd4a4b04" data-node-id="2085:374">
                      Thêm địa chỉ mới
                    </p>
                  </a>
                </div>
                <div className="a2-ad26b6c32" data-name="Saved address">
                  {profile ? (profile.addresses.length ? profile.addresses.map(address => <div key={address.id} className="saved-address">
                    <p>{address.address}, {address.ward}</p><p>{address.region}</p><p>{address.recipient} · {address.phone}</p>
                    {address.isDefault ? <small>Địa chỉ mặc định</small> : <button type="button" data-default-address={address.id}>Đặt làm mặc định</button>}
                  </div>) : <p>Chưa có địa chỉ. Thêm địa chỉ để sử dụng khi thanh toán.</p>) : <><p>123 Lê Lợi, phường Bến Thành</p><p>Thành phố Hồ Chí Minh</p><p>Điện thoại: 0901234567</p></>}
                </div>
                {onLogout && <button className="profile-logout" type="button" disabled={busy} onClick={onLogout}>{busy ? 'Đang xử lý…' : 'Đăng xuất'}</button>}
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
