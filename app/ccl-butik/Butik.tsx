"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Checkout from "./Checkout";
import { type CatalogProduct, formatPrice } from "@/lib/butik";

// Only bundled public catalog images use the new responsive variants.
const catalogImageSizes = "(max-width: 650px) calc(100vw - 68px), (max-width: 900px) calc(50vw - 70px), (max-width: 1280px) 48vw, 600px";
const isBundledImage = (src: string) => src.startsWith("/butik/");

export default function Butik({products}: {products: readonly CatalogProduct[]}) {
  const [category, setCategory] = useState("Vše");
  const [cart, setCart] = useState<Record<string,number>>({});
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const categories = Array.from(new Set(products.filter(p=>p.published).map(p=>p.category)));
  const visibleProducts = products.filter(p=>p.published && (category === "Vše" || p.category === category));
  const items = products.filter(p=>cart[p.id]>0).map(p=>({productId:p.id,name:p.name,image:p.image,price:p.price,quantity:cart[p.id]}));
  useEffect(()=>{if(open)document.getElementById("kosik")?.scrollIntoView({block:"start"});},[open]);
  const count = items.reduce((s,p)=>s+p.quantity,0);
  function add(id:string){setCart(c=>({...c,[id]:Math.min(20,(c[id]||0)+1)}));setMessage("Produkt je v košíku.");}
  return <main id="main-content" className="butik">
    <section className="butik-hero">
      <Image src="/butik/darkove-baleni.jpg" alt="" fill sizes="100vw" className="butik-hero-photo" fetchPriority="high" loading="eager" />
      <div className="butik-wrap">
        <p className="butik-kicker">Výběr od Custom Cycling Lab</p>
        <h1>CCL <span>Butik.</span></h1>
        <div className="butik-intro"><div className="butik-intro-copy"><p>Obdaruj sebe nebo své blízké.</p><p className="butik-gift-note">Vybíráš poukaz jako dárek a nevíš si rady? Zavolej a vybereme ten správný. Každý poukaz bude hezky zabalený, aby udělal co největší radost.</p></div><div className="shop-actions"><button className="butik-button" onClick={()=>setOpen(true)}>Košík ({count})</button></div></div>
      </div>
    </section>
    <section id="nabidka" className="butik-wrap butik-catalog" aria-labelledby="catalog-title">
      <div className="butik-section-head"><div><p className="butik-kicker">Aktuálně v butiku</p><h2 id="catalog-title">Naše nabídka.</h2></div></div>
      {categories.length > 1 && <div className="butik-categories" aria-label="Kategorie produktů">{["Vše", ...categories].map(label => <button key={label} type="button" aria-pressed={category === label} onClick={() => setCategory(label)}>{label}</button>)}</div>}
      <p role="status">{message} {message&&<button className="cart-link" onClick={()=>setOpen(true)}>Přejít do košíku ({count})</button>}</p><div className="butik-grid">{visibleProducts.map((item) => <article key={item.id} className={`butik-card ${item.id === "komplet-pro-fajnsmekry" ? "premium" : ""}`}>
        <a className="butik-product-photo" href={item.image} target="_blank" rel="noopener noreferrer" aria-label={`Zvětšit obrázek: ${item.name}`}>
          <Image src={item.image} alt={`${item.name}, ${formatPrice(item.price)}`} width={1674} height={940} sizes={catalogImageSizes} unoptimized={!isBundledImage(item.image)} />
          <span>Zvětšit obrázek</span>
        </a>
        <div className="butik-card-body"><p className="butik-product-category">{item.category}</p><div className="butik-card-title"><h3>{item.name}</h3><strong>{formatPrice(item.price)}</strong></div>
          <p>{item.description}</p><ul>{item.short.map(line => <li key={line}>{line}</li>)}</ul>
          <details><summary>{item.kind === "voucher" ? "Co přesně poukázka zahrnuje" : "Podrobnosti produktu"}</summary><ul>{item.includes.map(line => <li key={line}>{line}</li>)}</ul><p>{item.note}</p></details>
          
          {item.kind === "voucher" ? <button className="butik-button" onClick={() => add(item.id)}>Vložit do košíku</button> : <a className="butik-button" href="tel:+420777732309">Informovat se o produktu</a>}
        </div>
      </article>)}</div>
      <p className="butik-catalog-note">Rozsah služeb odpovídá <a href="/cenik">ceníku CCL</a>. Po diagnostice spolu probereme rozsah práce a potřebné výměny před pokračováním servisu.</p>
    </section>
    {open && <section className="butik-wrap cart-section" id="kosik" aria-label="Nákupní košík">
      <div className="butik-section-head"><h2>Tvůj košík.</h2><button className="butik-button light" onClick={()=>setOpen(false)}>Pokračovat v nákupu</button></div>
      {!items.length ? <p>Košík je prázdný. Vyber si z naší nabídky.</p> : <>
      {items.map(item=><div className="cart-row" key={item.productId}><Image src={item.image} alt={item.name} width={180} height={101} sizes="(max-width: 650px) 110px, 180px" unoptimized={!isBundledImage(item.image)}/><div><h3>{item.name}</h3><p>{formatPrice(item.price)} / kus</p></div><label>Počet<input type="number" min={1} max={20} value={item.quantity} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=20)setCart(c=>({...c,[item.productId]:n}));}}/></label><strong>{formatPrice(item.price*item.quantity)}</strong><button className="cart-link" aria-label={`Odebrat ${item.name}`} onClick={()=>setCart(c=>{const copy={...c};delete copy[item.productId];return copy;})}>Odebrat</button></div>)}
      <Checkout key={items.map(p=>p.productId+":"+p.quantity).join("|")} items={items}/></>}
    </section>}
    <section className="butik-wrap butik-faq" aria-labelledby="faq-title"><h2 id="faq-title">Dobré vědět.</h2><div>
      <details><summary>Kde poukázku uplatním?</summary><p>V dílně Custom Cycling Lab, Podlešín 161/1. Termín servisu domluvíme na čísle +420 777 732 309.</p></details>
      <details><summary>Je voskování součástí kompletního servisu?</summary><p>Kompletní servis za 2 900 Kč zahrnuje běžné ošetření řetězu. Ultrazvukové čištění a voskování v horké lázni Dynamic jsou součástí poukázky Komplet pro fajnšmekry za 5 000 Kč.</p></details>
      <details><summary>Co když kolo potřebuje další opravy?</summary><p>Po diagnostice ti zavolám s návrhem řešení. Rozsah práce a potřebné výměny spolu probereme před pokračováním servisu.</p></details>
    </div></section>
  </main>;
}
