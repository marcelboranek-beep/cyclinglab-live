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
  ...pageMetadata("/ccl-butik", "CCL Butik | Custom Cycling Lab", "Pečlivě vybrané produkty a služby ze světa Custom Cycling Lab. Objev nabídku CCL Butiku, nyní se servisními poukázkami."),
  robots: { index: false, follow: false },
};
export default async function ButikPage() {
  const catalog = cloudEnabled() ? await cloudList("product") : process.env.VERCEL ? products : list("product");
  return <><Header /><Butik products={catalog} /><Footer /></>;
}
