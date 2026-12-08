import Header from './Header';
import { navigate } from '../page2/navigation';
import './account.css';
export function AccountHeader({ className = "", bagCount = 0 }: { className?: string; bagCount?: number }) {
 return <div className={`account-design account-header ${className}`} onClick={event=>{
  const target=(event.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
  if(target) event.stopPropagation();
  if(!target||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();navigate(target.getAttribute('href')!);
 }}><Header bagCount={bagCount}/></div>;
}
