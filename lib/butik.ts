export type CatalogProduct = {
  id: string;
  kind: "voucher" | "physical";
  category: string;
  name: string;
  headline: string;
  price: number;
  description: string;
  image: string;
  includes: readonly string[];
  short: readonly string[];
  note: string;
  published: boolean;
};

// One shared catalog for cards, future detail pages and order validation.
// Add products here until a persistent administration is connected.
export const products: readonly CatalogProduct[] = [
  {
    id: "zakladni-servis", kind: "voucher", category: "Servisní poukázky", image: "/butik/zakladni-servis-foto.png", published: true, name: "Základní servis", headline: "Radost z každé jízdy.", price: 1090,
    description: "Kontrola a seřízení pro pravidelně servisovaná kola, která nepotřebují kompletní rozborku.",
    includes: ["Seřízení řazení a brzd", "Dotažení důležitých spojů", "Kontrola opotřebení komponentů", "Kontrola tlaku a stavu plášťů", "Vyčištění a namazání řetězu"],
    short: ["Seřízení řazení a brzd", "Kontrola kola a dotažení spojů", "Vyčištění a namazání řetězu"],
    note: "Pro pravidelně servisovaná kola.",
  },
  {
    id: "kompletni-servis", kind: "voucher", category: "Servisní poukázky", image: "/butik/kompletni-servis-foto.png", published: true, name: "Kompletní servis", headline: "Péče do posledního detailu.", price: 2900,
    description: "Důkladná péče o celé kolo. Od diagnostiky a rozebrání až po finální seřízení a testovací jízdu.",
    includes: ["Umytí a diagnostika kola, konzultace řešení", "Kompletní rozebrání a vyčištění kola", "Čištění převodového systému ve speciálním roztoku", "Vyčištění středového a hlavového složení", "Namazání uložení sedlovky v rámu", "Výměna brzdové kapaliny", "Kontrola zapletených kol", "Složení a dotažení momentovým klíčem", "Běžné ošetření řetězu a testovací jízda", "Závěrečné vyleštění kola"],
    short: ["Kompletní rozebrání a vyčištění kola", "Péče o složení, brzdy a zapletená kola", "Složení, běžné ošetření řetězu a testovací jízda"],
    note: "Nezahrnuje ultrazvukové čištění ani horké voskování řetězu.",
  },
  {
    id: "komplet-pro-fajnsmekry", kind: "voucher", category: "Servisní poukázky", image: "/butik/darkove-baleni.jpg", published: true, name: "Komplet pro fajnšmekry", headline: "Péče, kterou kolo pozná.", price: 5000,
    description: "Kompletní servis, keramická ochrana a nadstandardní péče o řetěz. Pro ty, kteří milují každý detail.",
    includes: ["Kompletní servis kola", "Keramická ochrana KORREK TFC", "Dekontaminace laku", "U lesklého laku rozleštění jemných škrábanců", "Ultrazvukové čištění řetězu", "Voskování řetězu v horké lázni Dynamic"],
    short: ["Kompletní servis kola", "Keramická ochrana KORREK TFC", "Ultrazvukové čištění + horký vosk Dynamic"],
    note: "Jednotlivě 5 540 Kč. V balíčku ušetříš 540 Kč.",
  },
];
export const vouchers = products.filter(product => product.published && product.kind === "voucher");
export const formatPrice = (price: number) => new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(price);
