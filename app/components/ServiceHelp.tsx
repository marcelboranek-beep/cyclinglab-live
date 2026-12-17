"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

import { respond } from "../../lib/service-chat";

export default function ServiceHelp() {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [chat, setChat] = useState<(ReturnType<typeof respond> & {question:string})[]>([]);
  const log = useRef<HTMLDivElement>(null);
  const [busy,setBusy] = useState(false);
  if (path.startsWith("/admin") || path.startsWith("/ccl-butik")) return null;
  async function ask(value: string) {
    if (!value.trim() || busy) return;
    const fallback = respond(value,chat.at(-1)?.topic);
    const old = chat.slice(-3).flatMap(t=>[t.question,t.text.slice(0,900)]);
    setBusy(true);
    setChat([...chat,{...fallback,question:value.trim(),text:"Píšu…",href:""}]);
    requestAnimationFrame(() => { if(log.current) log.current.scrollTop = log.current.scrollHeight; });
    let text = fallback.text;
    {
      try {
        const res = await fetch("/api/service-chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify([...old,value.trim()]),signal:AbortSignal.timeout(15000)});
        if (!res.ok) throw new Error();
        const result = await res.json();
        if (result.offTopic) {
          fallback.href = "";
          fallback.topic = "";
        }
        if (!result.offTopic && fallback.topic === "broken-chain") {
          if (!result.offTopic && result.text) {
            text = "Na kole s přetrženým řetězem nepokračuj. " + result.text;
          }
        } else if (result.offTopic || fallback.topic !== "risk") text = result.text;
      } catch {
        text = "AI teď není dostupná. " + fallback.text;
      }
    }
    setChat([...chat,{...fallback,question:value.trim(),text}]);
    setBusy(false);
    requestAnimationFrame(() => { if(log.current) log.current.scrollTop = log.current.scrollHeight; });
  }
  return <>
    <button className="fixed bottom-5 right-4 z-[60] rounded-full bg-[#171d1b] px-5 py-3 text-sm font-semibold text-white shadow-lg cursor-pointer" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">Poradit se servisem?</button>
    <dialog ref={dialog} aria-label="CCL - Servisák Ferda" className="fixed inset-auto bottom-4 right-4 m-0 max-h-[90dvh] w-[min(390px,calc(100vw-32px))] overflow-auto rounded-2xl bg-white p-5 text-left text-sm text-[#171d1b] shadow-2xl backdrop:bg-black/25">
      <div className="flex items-center justify-between"><strong>CCL - Servisák Ferda</strong><button className="cursor-pointer p-2 text-xl" aria-label="Zavřít" onClick={() => dialog.current?.close()}>×</button></div>
      <div ref={log} role="log" className="max-h-[55dvh] overflow-y-auto py-3 leading-relaxed">
        <p>Ahoj! Poradím ti s cyklistikou, výběrem vybavení i servisem v CCL. Co tě zajímá?</p>
        {!chat.length && <div className="mt-4 flex flex-wrap gap-2">{["Nevím, jaký servis vybrat", "Kolo mi vrže", "Špatně mi řadí", "Vyzvednete u mě kolo?"].map(q => <button key={q} className="cursor-pointer rounded-full border border-stone-300 px-3 py-2 hover:bg-stone-100" onClick={() => ask(q)}>{q}</button>)}</div>}
        {chat.map(({question,text,href,label},i) => <div key={i}>
          <div className="ml-auto mt-4 w-fit max-w-[88%] break-words rounded-2xl rounded-br-sm bg-[#171d1b] px-4 py-2 text-white">{question}</div>
          <div className="mt-2 mr-4 rounded-2xl rounded-bl-sm bg-stone-100 p-3">{text}
            {href && <a className="mt-2 block font-semibold underline" href={href} onClick={() => dialog.current?.close()}>{label} ↗</a>}
          </div>
        </div>)}
      </div>
      <p className="text-xs opacity-75">Zprávy zpracovává AI přes Vercel a OpenAI. Nepiš osobní údaje. Odpovědi mohou být nepřesné.</p>
      <form className="mt-4 flex gap-2" onSubmit={e => {
        e.preventDefault();
        ask(String(new FormData(e.currentTarget).get("question")));
        e.currentTarget.reset();
      }}>
        <input readOnly={busy} className="min-w-0 flex-1 rounded-lg border border-stone-300 p-2 text-base" name="question" aria-label="Otázka k servisu" placeholder="Napiš otázku…" maxLength={180} required/>
        <button disabled={busy} className="cursor-pointer rounded-lg bg-[#171d1b] px-4 py-3 text-white">Zeptat se</button>
      </form>
    </dialog>
  </>;
}
