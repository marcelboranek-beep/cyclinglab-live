"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

import { respond } from "../../lib/service-chat";

export default function ServiceHelp() {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [chat, setChat] = useState<(ReturnType<typeof respond> & {question:string})[]>([]);
  const log = useRef<HTMLDivElement>(null);
  if (path.startsWith("/admin") || path.startsWith("/ccl-butik")) return null;
  function ask(value: string) {
    if (!value.trim()) return;
    setChat(old => [...old, {question:value.trim(), ...respond(value,old.at(-1)?.topic)}]);
    requestAnimationFrame(() => { if(log.current) log.current.scrollTop = log.current.scrollHeight; });
  }
  return <>
    <button className="fixed bottom-5 right-4 z-[60] rounded-full bg-[#171d1b] px-5 py-3 text-sm font-semibold text-white shadow-lg cursor-pointer" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">Poradit se servisem?</button>
    <dialog ref={dialog} aria-label="Servisní pomocník CCL" className="fixed inset-auto bottom-4 right-4 m-0 max-h-[90dvh] w-[min(390px,calc(100vw-32px))] overflow-auto rounded-2xl bg-white p-5 text-left text-sm text-[#171d1b] shadow-2xl backdrop:bg-black/25">
      <div className="flex items-center justify-between"><strong>CCL · Servisní pomocník</strong><button className="cursor-pointer p-2 text-xl" aria-label="Zavřít" onClick={() => dialog.current?.close()}>×</button></div>
      <div ref={log} role="log" className="max-h-[55dvh] overflow-y-auto py-3 leading-relaxed">
        <p>Ahoj! Co tě na kole trápí? Klidně mi popiš, co slyšíš nebo kdy se problém objevuje.</p>
        {!chat.length && <div className="mt-4 flex flex-wrap gap-2">{["Nevím, jaký servis vybrat", "Kolo mi vrže", "Špatně mi řadí", "Vyzvednete u mě kolo?"].map(q => <button key={q} className="cursor-pointer rounded-full border border-stone-300 px-3 py-2 hover:bg-stone-100" onClick={() => ask(q)}>{q}</button>)}</div>}
        {chat.map(({question,text,href,label},i) => <div key={i}>
          <div className="ml-auto mt-4 w-fit max-w-[88%] break-words rounded-2xl rounded-br-sm bg-[#171d1b] px-4 py-2 text-white">{question}</div>
          <div className="mt-2 mr-4 rounded-2xl rounded-bl-sm bg-stone-100 p-3">{text}
            {href && <a className="mt-2 block font-semibold underline" href={href} onClick={() => dialog.current?.close()}>{label} ↗</a>}
          </div>
        </div>)}
      </div>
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
