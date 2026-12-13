import { useState } from 'react';
const imgProperty1Pic = "/assets/account/PicProfile-imgProperty1Pic.png";
const imgPic = "/assets/account/PicProfile-imgPic.png";
const imgShadow = "/assets/account/PicProfile-imgShadow.svg";

type PicProfileProps = {
  className?: string;
  avatarUrl?: string | null;
  onAvatar?: (file: File) => void;
  disabled?: boolean;
  property1?: "pic" | "pic edit";
};

export default function PicProfile({ className, property1 = "pic", avatarUrl, onAvatar, disabled }: PicProfileProps) {
  const [hovered, setHovered] = useState(false);
  const isPicEdit = hovered || property1 === "pic edit";
  return (
    <div className={className || "a2-9587f51bd"} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} data-avatar="true" id={isPicEdit ? "node-2125_357" : "node-2125_356"}>
      {<img alt="" className="a2-8faf267d3" height="191" src={avatarUrl || imgProperty1Pic} width="191" />}
      {( 
        <div className="account-avatar-hover" style={{opacity:isPicEdit?1:0}}> 
          <div className="a2-0eccfa18c" data-node-id="2125:350" data-name="PIC">
            <img alt="" className="a2-8faf267d3" height="191" src={avatarUrl || imgPic} width="191" />
          </div>
          <div className="a2-0eccfa18c" data-node-id="2125:351" data-name="shadow">
            <img alt="" className="a2-8faf267d3" src={imgShadow} />
          </div>
          <div className="a2-10e452e54" data-node-id="2125:355" data-name="edit pro pic">
            <div className="a2-c323305a4" data-node-id="2125:353" />
            <p className="a2-9621b45ff" data-node-id="2125:354">
              Đổi ảnh đại diện
            </p>
          </div>
        </div>
      )}
      {onAvatar && <input className="avatar-upload" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Đổi ảnh đại diện" disabled={disabled} onChange={event => { const file = event.target.files?.[0]; if (file) onAvatar(file); event.target.value = ""; }} />}
    </div>
  );
}
