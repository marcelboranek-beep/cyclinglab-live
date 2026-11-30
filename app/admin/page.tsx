import Admin from './ui';
import { cloudEnabled } from '@/lib/cloud-store';
export const dynamic='force-dynamic';
import './style.css';
export const metadata={title:'CCL Butik — administrace',robots:{index:false,follow:false}};
export default function Page(){return <Admin cloud={cloudEnabled()}/>;}
