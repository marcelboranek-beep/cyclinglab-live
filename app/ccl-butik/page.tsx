import Header from "../components/Header";
import Footer from "../components/Footer";
import { pageMetadata } from "@/lib/site";
import { cloudEnabled, cloudList } from "@/lib/cloud-store";
import Butik from "./Butik";
import { list } from "@/lib/admin-store";
import { products } from "@/lib/butik";
export const dynamic = "force-dynamic";
import "./butik.css";

export const metadata = {
  ...pageMetadata("/ccl-butik", "Dárkové poukazy na servis kol | CCL Butik", "Dárkové poukazy na servis kol v Custom Cycling Lab v Podlešíně. Vyber poukaz na služby dílny u Slaného."),
};
export default async function ButikPage() {
  const catalog = cloudEnabled() ? await cloudList("product") : process.env.VERCEL ? products : list("product");
  return <><Header /><Butik products={catalog} /><Footer /></>;
}
