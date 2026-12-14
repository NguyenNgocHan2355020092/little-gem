import type { CustomerProfile } from "../commerce/api";
import PicProfile from './PicProfile';
const imgRollerLeft = "/assets/account/ChangeInfo-imgRollerLeft.svg";
const imgRollerRight = "/assets/account/ChangeInfo-imgRollerRight.svg";

export default function ChangeInfo({ profile, busy = false, onAvatar }: { profile?: CustomerProfile; busy?: boolean; onAvatar?: (file: File) => void }) {
  return (
    <div className="a2-fb583fbe1" data-node-id="2106:645" data-name="change info">
      <div className="a2-0ede95bf4" data-node-id="2106:646" data-name="paper">
        <div className="a2-b7fab0a65" data-node-id="2106:647" data-name="paper" />
        <div className="a2-1b3bf5b74" data-node-id="2119:1069" data-name="English change address content">
          <div className="a2-d2d04b165" data-node-id="2119:1070" data-name="Page introduction">
            <p className="a2-8f99f596e" data-node-id="2119:1072">
              Chỉnh sửa thông tin
            </p>
          </div>
          <div className="a2-e45c18e99" data-node-id="2119:1074" data-name="Personal information section">
            <div className="a2-7b62e9a74" data-node-id="2119:1121" data-name="Save or cancel">
              <button type="submit" disabled={busy} className="a2-4f8875d10" data-node-id="2119:1122" data-name="Save">
                <p className="a2-2109c6a9f" data-node-id="2119:1123">
                  {busy ? "Đang lưu…" : "Lưu"}
                </p>
              </button>
              <a className="a2-8ff2d6320" data-node-id="2119:1124" data-name="Cancel" href="/account/profile">
                <p className="a2-aab55abf8" data-node-id="2119:1125">
                  Hủy
                </p>
              </a>
            </div>
            <div className="a2-a3742fb99" data-node-id="2119:1083" data-name="Phone number">
              <p className="a2-bff1b79ec" data-node-id="2119:1084">
                SỐ ĐIỆN THOẠI
              </p>
              <div className="a2-560e1711e" data-node-id="2119:1085" data-name="Phone number input">
                <input className="a2-110fd709e" data-node-id="2119:1086" aria-label="Số điện thoại" name="phone" type="tel" pattern="(0|\+84)[0-9]{9,10}" defaultValue={profile ? profile.phone || "" : "0901234567"} />
              </div>
            </div>
            <div className="a2-62f467a4e" data-node-id="2125:344" data-name="EMAIL">
              <p className="a2-bff1b79ec" data-node-id="2125:345">
                EMAIL
              </p>
              <div className="a2-560e1711e" data-node-id="2125:346" data-name="MAIL input"><input name="email" type="email" required maxLength={254} defaultValue={profile?.email || ""} aria-label="Email" style={{width:"100%",fontSize:15}} /></div>
            </div>
            <div className="a2-8de65866e" data-node-id="2119:1079" data-name="Full name">
              <p className="a2-bff1b79ec" data-node-id="2119:1080">
                HỌ VÀ TÊN
              </p>
              <div className="a2-560e1711e" data-node-id="2119:1081" data-name="Full name input">
                <input className="a2-110fd709e" data-node-id="2119:1082" aria-label="Họ và tên" name="name" required maxLength={200} defaultValue={profile?.name ?? "Nguyen Van A"} />
              </div>
            </div>
            <div className="a2-e5a1bc13e" data-node-id="2125:337" data-name="GENDER">
              <p className="a2-bff1b79ec" data-node-id="2125:338">
                GIỚI TÍNH
              </p>
              <div className="a2-c1c2424de" data-node-id="2125:339" data-name="GENDER input"><select aria-label="Giới tính" name="gender" defaultValue={profile?.gender || ""}><option value="">—</option><option value="female">Nữ</option><option value="male">Nam</option><option value="other">Khác</option></select></div>
            </div>
            <div className="a2-032c08212" data-node-id="2125:341" data-name="DATE OF BIRTH">
              <p className="a2-bff1b79ec" data-node-id="2125:342">
                NGÀY SINH
              </p>
              <div className="a2-0744cce0c" data-node-id="2125:343" data-name="DATE input"><input name="dateOfBirth" type="date" min="1900-01-01" max={new Date().toISOString().slice(0,10)} defaultValue={profile?.dateOfBirth || ""} aria-label="Ngày sinh" style={{width:"100%",fontSize:15}} /></div>
            </div>
            <div className="a2-26b3b67d7" data-node-id="2125:349" data-name="PIC">
              <PicProfile className="a2-265fdd960" avatarUrl={profile?.avatarUrl} onAvatar={onAvatar} disabled={busy} />
            </div>
          </div>
        </div>
      </div>
      <div className="a2-3bfb62164" data-node-id="2106:648" data-name="roller-left">
        <div className="a2-c644064a3">
          <img alt="" className="a2-acc3667e9" src={imgRollerLeft} />
        </div>
      </div>
      <div className="a2-9672f8cf6" data-node-id="2106:649" data-name="roller-right">
        <div className="a2-52dff2011">
          <img alt="" className="a2-acc3667e9" src={imgRollerRight} />
        </div>
      </div>
    </div>
  );
}
