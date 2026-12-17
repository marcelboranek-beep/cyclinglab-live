"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

const contact = ["Zavolat do CCL", "tel:+420777732309"];
const prices = ["Zobrazit ceník", "/cenik"];
const booking = ["Poptat servis", "/#servis"];

function answer(input: string) {
  const q = input.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  if (/nebrzd|prask|havari|nehod|po padu|vule|bezpec|muzu jet|mohu jet|propada/.test(q))
    return ["Na kole zatím nejezdi. Zavolej do dílny a domluv kontrolu před další jízdou.", ...contact];
  if (/svoz|vyzved|odvoz|dovez/.test(q))
    return ["Kolo můžeme po domluvě vyzvednout. Při poptávce uveď obec a kdy se ti předání hodí.", "Vyzvednutí kola", "/vyzvednuti"];
  if (/kde|adresa|otevir|telefon|kontakt|otevren/.test(q))
    return ["Dílna je v Podlešíně u Slaného. Před návštěvou se domluv na čísle +420 777 732 309.", "Kontakt a mapa", "/kontakt"];
  if (/dlouho|trva|termin|objedn|rezerv|kdy|volno/.test(q))
    return ["Po předchozí rezervaci se dá kompletní servis zvládnout i za jeden den. Napiš typ kola, co potřebuješ a kdy se ti to hodí. Termín potvrdí dílna.", ...booking];
  if (/poukaz|darek/.test(q)) return ["V CCL Butiku najdeš servisní poukázky v PDF i v tištěné podobě.", "CCL Butik", "/ccl-butik"];
  if (/fajnsm/.test(q)) return ["Komplet pro fajnšmekry za 5 000 Kč zahrnuje kompletní servis, keramickou ochranu KORREK TFC a ultrazvukové čištění řetězu s horkým voskem.", ...prices];
  if (/preskak|chrasti|vrz|skripe|pisk|neradi|drhn|klepe/.test(q))
    return ["Příčinu bez prohlídky spolehlivě neurčím. Popiš dílně, odkud problém vychází a jestli se projevuje při šlapání, brzdění nebo jízdě na volnoběh.", ...contact];
  if (/vosk|ultrazvuk/.test(q)) return ["Ultrazvukové čištění řetězu a voskování v horké lázni stojí 650 Kč včetně vosku.", "Péče o řetěz", "/pece-o-retez"];
  if (/zakladni|kompletni|velky servis|maly servis|vybrat servis|servis vybrat|jaky servis|cena servisu|stoji servis|stoji u vas servis|cenik|za servis|^servis\b/.test(q))
    return ["U pravidelně udržovaného kola obvykle stačí základní servis za 1 090 Kč. Zahrnuje seřízení brzd a řazení, kontrolu opotřebení a péči o řetěz. Kompletní servis za 2 900 Kč přidává rozebrání, důkladné čištění, výměnu brzdové kapaliny a testovací jízdu.", ...prices];
  return ["Na tohle nemám připravenou odpověď. Zavolej na +420 777 732 309 a probereme tvoje kolo osobně.", ...contact];
}

export default function ServiceHelp() {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reply, setReply] = useState<string[]>([]);
  if (path.startsWith("/admin") || path.startsWith("/ccl-butik")) return null;
  function ask(value: string) {
    if (value.trim()) setReply([value.trim(), ...answer(value)]);
  }
  return <>
    <button className="fixed bottom-5 right-4 z-[60] rounded-full bg-[#171d1b] px-5 py-3 text-sm font-semibold text-white shadow-lg cursor-pointer" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">Poradit se servisem?</button>
    <dialog ref={dialog} aria-label="Servisní pomocník CCL" className="fixed inset-auto bottom-4 right-4 m-0 max-h-[90dvh] w-[min(390px,calc(100vw-32px))] overflow-auto rounded-2xl bg-white p-5 text-left text-sm text-[#171d1b] shadow-2xl backdrop:bg-black/25">
      <div className="flex items-center justify-between"><strong>CCL · Servisní pomocník</strong><button className="cursor-pointer p-2 text-xl" aria-label="Zavřít" onClick={() => dialog.current?.close()}>×</button></div>
      <p className="my-3">Ahoj! Odpovídám na časté dotazy. Vyber téma nebo napiš otázku.</p>
      <div className="flex flex-wrap gap-2">{["Jaký servis vybrat?", "Kolik stojí voskování?", "Jak dlouho servis trvá?", "Vyzvednete kolo?"].map(q => <button key={q} className="cursor-pointer rounded-full border border-stone-300 px-3 py-2 hover:bg-stone-100" onClick={() => ask(q)}>{q}</button>)}</div>
      <div aria-live="polite">{reply.length > 0 && <div className="mt-4 rounded-xl bg-stone-100 p-4 leading-relaxed"><strong className="break-words">{reply[0]}</strong><p className="my-2">{reply[1]}</p><a className="underline" href={reply[3]} onClick={() => dialog.current?.close()}>{reply[2]} ↗</a></div>}</div>
      <form className="mt-4 flex gap-2" onSubmit={e => {
        e.preventDefault();
        ask(String(new FormData(e.currentTarget).get("question")));
        e.currentTarget.reset();
      }}>
        <input className="min-w-0 flex-1 rounded-lg border border-stone-300 p-2 text-base" name="question" aria-label="Otázka k servisu" placeholder="Napiš otázku…" maxLength={180} required/>
        <button className="cursor-pointer rounded-lg bg-[#171d1b] px-4 py-3 text-white">Zeptat se</button>
      </form>
    </dialog>
  </>;
}
