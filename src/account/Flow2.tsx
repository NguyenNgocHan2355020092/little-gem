import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { motion, useAnimate, useReducedMotion } from 'motion/react';
import Profile from './Profile';
import ChangeInfo from './ChangeInfo';
import AddAddress from './AddAddress';
import { AccountHeader } from './AccountHeader';
import './account.css';

export const FLOW2_IDS = ['2106:628', '2125:419', '2106:645', '2125:456', '2125:291', '2125:557'];
const next: Record<string, string> = { '2125:419':'2106:645', '2125:456':'2125:291', '2125:557':'2106:628' };
const edges: Record<string,string> = { '2085:357':'2125:419', '2085:373':'2125:456', '2119:1122':'2125:557', '2119:1124':'2125:557', '2125:329':'2125:557', '2125:331':'2125:557' };
const surface = (id:string) => id === '2106:628' ? 'profile' : id === '2106:645' ? 'edit' : id === '2125:291' ? 'address' : '';
const requested = () => { const id = new URLSearchParams(location.search).get('frame') || ''; return FLOW2_IDS.includes(id) ? id : '2106:628'; };
export function Flow2() {
 const [frame,setFrame] = useState(requested);
 const [busy,setBusy] = useState(false);
 const [scale,setScale] = useState(() => Math.min(1,innerWidth/1728,innerHeight/1117));
 const [scope,animate] = useAnimate(); const reduced=useReducedMotion();
 const current=useRef(frame); const locked=useRef(false); const generation=useRef(0);
 const timers=useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
 const running=useRef<{stop:()=>void}[]>([]);
 const review=new URLSearchParams(location.search).get('review')==='1';
 function cancel() { generation.current++; clearTimeout(timers.current); running.current.forEach(c=>c.stop());running.current=[];locked.current=false; }
 function schedule(id:string) { if(next[id]&&!review) timers.current=setTimeout(()=>void go(next[id],false),800); }
 async function go(id:string,click:boolean) {
  if(locked.current)return;
  clearTimeout(timers.current);locked.current=true;setBusy(true);const token=++generation.current;
  running.current=['profile','edit','address'].map(key=>animate(`[data-surface="${key}"]`,{opacity:surface(id)===key?1:0},{duration:reduced?0:0.3,ease:[0,0,0.58,1]}));
  await Promise.all(running.current);
  if(token!==generation.current)return;
  current.current=id;setFrame(id);locked.current=false;setBusy(false);
  const url=new URL(location.href);url.searchParams.set('frame',id);url.searchParams.set('flow','2');
  if(click)history.pushState({frameId:id},'',url);else history.replaceState({frameId:id},'',url);
  schedule(id);
 }
 useEffect(()=>{
  const resize=()=>setScale(Math.min(1,innerWidth/1728,innerHeight/1117));
  const pop=()=>{cancel();const id=requested();current.current=id;setFrame(id);setBusy(false);['profile','edit','address'].forEach(key=>animate(`[data-surface="${key}"]`,{opacity:surface(id)===key?1:0},{duration:0}));schedule(id);};
  window.addEventListener('resize',resize);window.addEventListener('popstate',pop);schedule(current.current);
  return()=>{cancel();window.removeEventListener('resize',resize);window.removeEventListener('popstate',pop);};
 },[]);
 function click(event:MouseEvent) { const target=event.target as HTMLElement;const node=target.closest<HTMLElement>('a[data-node-id], button[data-node-id]');const id=node?.dataset.nodeId||'';if(edges[id]){event.preventDefault();void go(edges[id],true);} }
 return <main className="viewport" aria-label="Account Flow 2">
  <div className="scaled-frame" style={{width:1728*scale,height:1117*scale}}>
   <div ref={scope} className="design-canvas account-design" style={{transform:`scale(${scale})`}} data-frame-id={frame} data-phase={busy?'animating':'settled'} onClick={click}>
    <div className="account-base" aria-hidden="true" inert><Profile/></div>
    {([['profile',Profile],['edit',ChangeInfo],['address',AddAddress]] as const).map(([key,Component])=><motion.div key={key} data-surface={key} className="account-surface" initial={{opacity:surface(frame)===key?1:0}} inert={busy||surface(frame)!==key} aria-hidden={busy||surface(frame)!==key}><Component/></motion.div>)}
    <AccountHeader/>
   </div>
  </div>
 </main>;
}
