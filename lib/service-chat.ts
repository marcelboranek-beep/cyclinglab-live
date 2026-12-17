const jobs = [
  [/bezdu.*pask/, "Nalepení pásky DT Swiss na jeden ráfek stojí 300 Kč včetně pásky."],
  [/dus[ei]|pichl|defekt/, "Výměna duše stojí 180 Kč za práci. Duše se platí zvlášť."],
  [/plast/, "Výměna pláště stojí 200 Kč za práci, plášť se platí zvlášť."],
  [/lank/, "Výměna lanka včetně seřízení stojí 300 Kč plus materiál."],
  [/centrov|osmick/, "Centrování stojí 300 Kč za jedno kolo."],
  [/vypleteni|vyplest/, "Vypletení kola stojí 1 200 až 1 400 Kč za práci."],
  [/prehaz|razen|neradi|spatne (mi )?radi|radi spatne|preskak|nepreha/, "Samotné seřízení přehazovačky stojí 200 Kč. Pokud řetěz přeskakuje pod zátěží, může být opotřebený i pohon. To se pozná při kontrole."],
  [/fajnsm/, "Komplet pro fajnšmekry stojí 5 000 Kč. K kompletnímu servisu přidává keramickou ochranu KORREK TFC a ultrazvukové čištění řetězu s horkým voskem."],
  [/zaklad|maly servis|mensi|levnejs/, "Základní servis stojí 1 090 Kč. Zahrnuje seřízení brzd a řazení, kontrolu spojů, plášťů a opotřebení i vyčištění a namazání řetězu."],
  [/komplet|velky servis|vetsi|drazsi|general|rozebr/, "Kompletní servis stojí 2 900 Kč. Kolo v dílně rozeberou, vyčistí, zkontrolují ložiska a kola, vymění brzdovou kapalinu a po složení ho projedou."],
] as const;

export function respond(input: string, previous = "") {
  const q = input.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const say = (text: string, topic = previous, href = "", label = "") => ({text,topic,href,label});
  const call = (text: string, topic = "other") => say(text,topic,"tel:+420777732309","Zavolat do CCL");
  const price = (text: string) => say(text,text,"/cenik","Celý ceník");
  const amount = /kolik|cen[auy]|stoji|vyjde|za co/.test(q);
  if (/retez/.test(q) && /prask|pretr|roztr|utrh|rozpoj|rupl|rupnul|trhl/.test(q))
    return call("Na kole s přetrženým řetězem nepokračuj. Pokud se řetěz zamotal do výpletu nebo přehazovačky, neotáčej pedály ani zadním kolem a zajisti odvoz. Rozpojila se rychlospojka, nebo praskl samotný článek?", "broken-chain");
  if (/nebrzd|prask|havari|nehod|po padu|vule|bezpec|muzu jet|mohu jet|propada|selhal|brzd.*(slab|nefung|netah)|unik.*kapalin/.test(q))
    return call("Na kole teď nejezdi. Zavolej do dílny a domluv kontrolu před další jízdou.", "risk");
  if (/svoz|vyzved|odvoz|dovez|pro kolo/.test(q) || (previous === "pickup" && /km|kilometr|kolik|cen/.test(q))) {
    const km = Number(q.match(/(\d{1,3})\s*(?:km|kilometr)/)?.[1]);
    return say((km ? "Při vzdálenosti "+km+" km vyjde vyzvednutí i vrácení dohromady na "+km*8+" Kč. " : "")+"Počítá se 8 Kč za kilometr jen za jednu cestu z Podlešína. Adresu a termín si domluvíš s dílnou.", "pickup","/vyzvednuti","Jak funguje svoz");
  }
  if (/kde (jste|vas|sidli|najdu|mate)|adresa|otevir|telefon|kontakt|otevren/.test(q))
    return say("Dílna je v Podlešíně u Slaného. Než vyrazíš, domluv se na čísle +420 777 732 309.",previous,"/kontakt","Kontakt a mapa");
  if (/objedn|rezerv|termin|volno|privezt|poptat/.test(q))
    return say("Do poptávky napiš, jaké máš kolo, co potřebuješ a kdy se ti to hodí. Volný termín ti potvrdí dílna.",previous,"/#servis","Poptat servis");
  if (/jak dlouho|trva|za jak dlouho|na pockani/.test(q) && !/vydrz/.test(q))
    return say(previous.startsWith("Kompletní servis") || (!previous && /servis/.test(q)) || /komplet/.test(q) ? "Po rezervaci se dá kompletní servis zvládnout i za jeden den. Konkrétní termín potvrdí dílna." : "Přesný čas záleží na stavu kola a vytížení dílny. Pošli poptávku a domluv si termín.",previous,"/#servis","Poptat servis");
  if (/poukaz|darek/.test(q)) return say("Poukázku můžeš dostat e-mailem v PDF, vyzvednout tištěnou nebo si ji nechat poslat za 65 Kč.", "gift","/ccl-butik","Vybrat poukázku");
  if (/brzd/.test(q)) return call("Pokud brzdy nefungují spolehlivě, na kole nejezdi. Seřízení je součástí základního servisu za 1 090 Kč. Cenu samostatné opravy upřesní dílna podle závady.", "brakes");
  if (/vrz|lup|skripe|klep|chrast|cvak|pisk/.test(q) && !/slap|pedal|volnobeh/.test(q))
    return say("Kdy ten zvuk slyšíš? Při šlapání, při brzdění, nebo i když se kolo jen veze?", "noise");
  if ((previous === "noise" || /vrz|lup|skripe|klep|chrast|cvak|pisk/.test(q)) && /slap|pedal|volnobeh|veze|porad/.test(q))
    return call(/slap|pedal/.test(q) ? "Při šlapání může zvuk vycházet z pedálů, středu i řetězu. Pomůže vědět, jestli se opakuje s každou otáčkou klik. Řekni to při domluvě kontroly." : "Pokud se zvuk ozývá i bez šlapání, řekni při domluvě kontroly, jestli se jeho rytmus mění s rychlostí kola.");
  if (/vosk|ultrazvuk|cist.*retez|retez.*cist/.test(q) && !/fajnsm/.test(q)) {
    if (/vydrz|jak casto/.test(q)) return call("Výdrž závisí na počasí, povrchu a nájezdu. Pro konkrétní doporučení se s dílnou poděl o to, kde a jak často jezdíš.");
    return price("Samotné voskování v horké lázni stojí 350 Kč včetně vosku. Ultrazvukové čištění vyjde na 300 Kč, obojí dohromady na 650 Kč.");
  }
  if (/rozdil|porovnat|zaklad.*komplet|komplet.*zaklad/.test(q))
    return price("Základní servis za 1 090 Kč je kontrola a seřízení bez kompletní rozborky. Při kompletním za 2 900 Kč se kolo navíc rozebere, důkladně vyčistí a vymění se brzdová kapalina.");
  for (const [pattern,text] of jobs) if (pattern.test(q)) return price(text);
  if (previous === "choose" && /pravidel|nedavno|letos|jen serid|pred sezon|kontrol/.test(q)) return price(jobs[8][1]);
  if (previous === "choose" && /rok|let|dlouho|nikdy|nevim|sezon/.test(q)) return price("Po delší pauze bych začal kontrolou stavu kola. Pokud bude potřeba rozborka, "+jobs[9][1].replace("Kompletní","kompletní"));
  if (amount && previous.endsWith(".") && q.split(" ").length < 7 && !/servis|vymen|oprava|opravu/.test(q)) return price(previous);
  if (/servis|prohlidk|serid|cenik|udrzb/.test(q))
    return say("Základní servis vyjde na 1 090 Kč, kompletní na 2 900 Kč. Kdy bylo kolo naposledy v dílně a co tě na něm teď trápí?", "choose","/cenik","Porovnat služby");
  if (/dekuj|diky/.test(q)) return say("Rádo se stalo. Ať se dobře jezdí!");
  if (/^(ahoj|dobry den|cau|zdravim)[ !,.]*$/.test(q)) return say("Ahoj! Co potřebuješ na kole vyřešit?");
  return call("Tady si nejsem jistý. Zkus popsat, co na kole pozoruješ a kdy se to děje, nebo zavolej přímo do dílny na 777 732 309.",previous);
}
