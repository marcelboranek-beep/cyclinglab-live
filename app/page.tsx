import { buildPhotos } from "../lib/build-photos";
import Image from "next/image";
import Header from "./components/Header";

import Footer from "./components/Footer";
import ServiceForm from "./components/ServiceForm";

function AnimatedCounter({
  target,
  suffix = "",
}: {
  target: number;
  suffix?: string;
}) {
  return (
    <span>
      {target}
      {suffix}
    </span>
  );
}
export default function CustomCyclingLab() {
  const services = [
    {
      title: "Individuální servis kol",
      href: "/servis-kol",
      linkLabel: "Jak probíhá servis kol",
      text: "Kompletní péče o tvoje kolo s důrazem na detail.",
    },
    {
      title: "Individuální stavby kol",
      href: "/stavby-kol",
      linkLabel: "Prohlédnout stavby kol",
      text: "Kolo na míru individuálním požadavkům.",
    },
    {
      title: "Vyzvednutí kola u zákazníka",
      href: "/vyzvednuti",
      linkLabel: "Jak funguje svoz kola",
      text: "Nemáš čas? Nevadí, kolo si vyzvednu, kde bude potřeba.",
    },
    {
      title: "Odborná konzultace",
      href: "/konzultace",
      linkLabel: "Domluvit konzultaci",
      text: "Pomohu s výběrem, nastavením a seřízením tvého kola.",
    },
  ];

  return (
    <main
      id="main-content"
      className="bg-[#f5f4f1] text-black min-h-screen font-sans"
    >
      <Header />
      <section className="relative min-h-[760px] md:min-h-screen overflow-hidden bg-black text-white">
        <Image
          src="/hero-bike.jpg"
          fill
          preload
          sizes="100vw"
          alt="Kolo v dílně Custom Cycling Lab v Podlešíně"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent pointer-events-none"></div>

        <div className="relative z-10 max-w-3xl px-6 sm:px-16 pt-28 md:pt-36 pb-12">
          <div className="max-w-2xl">
            <p className="mb-5 text-xs uppercase tracking-[0.18em] text-white/70">
              Servis a stavby kol · Podlešín u Slaného
            </p>
            <h1 className="text-4xl leading-tight sm:text-5xl md:text-7xl font-light">
              Servis kol v Podlešíně u Slaného
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/85">
              Od seřízení po kompletní servis silničních, gravelových i horských kol.
              Pro zákazníky ze Slaného, Kladna a okolí nabízím i svoz po domluvě.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#servis" className="inline-block bg-white border border-white text-black px-5 py-3 uppercase tracking-wider text-sm hover:bg-transparent hover:text-white transition">
                Objednat servis
              </a>
              <a href="/cenik" className="inline-block border border-white px-5 py-3 uppercase tracking-wider text-sm hover:bg-white hover:text-black transition">
                Ceník servisu
              </a>
            </div>
            <div className="mt-10 md:mt-16 grid grid-cols-3 gap-4 md:gap-8 max-w-3xl">
              <div>
                <div className="text-3xl md:text-5xl font-light text-white">
                  <AnimatedCounter target={295} suffix="+" />
                </div>
                <div className="mt-2 text-[10px] uppercase tracking-[0.25em] text-white/50">
                  kol na zakázku
                </div>
              </div>

              <div>
                <div className="text-3xl md:text-5xl font-light text-white">
                  <AnimatedCounter target={10} suffix="+" />
                </div>
                <div className="mt-2 text-[10px] uppercase tracking-[0.25em] text-white/50">
                  Let zkušeností
                </div>
              </div>

              <div>
                <div className="text-3xl md:text-5xl font-light text-white">
                  <AnimatedCounter target={100} suffix="%" />
                </div>
                <div className="mt-2 text-[10px] uppercase tracking-[0.25em] text-white/50">
                  Individuální přístup
                </div>
              </div>
            </div>


          </div>
        </div>
      </section>

      <section
        id="services"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-0 border-t border-black/10"
      >
        {services.map((service, index) => (
          <div
            key={index}
            className="border-b border-r border-black/10 p-10 md:p-14 min-h-[320px] flex flex-col justify-between"
          >
            <div>
              <div className="mb-10 text-sm uppercase tracking-[0.25em] text-black/40">
                0{index + 1}
              </div>

              <h3 className="text-3xl font-light leading-snug max-w-xs">
                {service.title}
              </h3>

              <p className="mt-8 text-black/60 leading-relaxed max-w-sm">
                {service.text}
              </p>
            </div>

            <a
              href={service.href}
              className="mt-12 inline-block uppercase tracking-[0.2em] text-sm border-b border-black pb-2"
            >
              {service.linkLabel}
            </a>
          </div>
        ))}
      </section>

      <section className="px-8 py-16 md:px-16 border-b border-black/10">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-light">Péče o řetěz a ochrana laku</h2>
          <p className="mt-5 text-black/70 max-w-3xl">
            Vedle servisu kol nabízím ultrazvukové čištění a horké voskování
            řetězů Dynamic i keramickou ochranu KORREK TFC. Podrobnosti, rozsah
            a ceny najdeš u jednotlivých služeb.
          </p>
          <div className="mt-7 flex flex-wrap gap-6">
            <a href="/pece-o-retez" className="underline">
              Ultrazvukové čištění a horké voskování řetězu ↗
            </a>
            <a href="/keramicka-ochrana-kola" className="underline">
              Keramická ochrana kola KORREK TFC ↗
            </a>
          </div>
        </div>
      </section>
      <section id="work" className="bg-black text-white px-8 py-24 md:px-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          <div>
            <p className="uppercase tracking-[0.3em] text-sm text-white/50">
              Stavby kol
            </p>

            <h2 className="mt-8 text-5xl md:text-6xl font-light leading-tight">
              Každé kolo
              <br />
              má svůj příběh.
            </h2>

            <a
              href="/stavby-kol"
              className="mt-12 inline-block border-b border-white pb-2 uppercase tracking-[0.2em] text-sm hover:opacity-70 transition"
            >
              Stavby kol
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {buildPhotos.map((photo) => (
              <Image
                key={photo.src}
                width={1800}
                height={1200}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                src={photo.src}
                alt={photo.alt}
                className="aspect-[3/2] w-full h-auto object-contain bg-[#171e1b]"
              />
            ))}
          </div>
        </div>
      </section>

      <section
        id="about"
        className="grid grid-cols-1 lg:grid-cols-2 gap-16 px-8 py-24 md:px-16 items-center"
      >
        <Image
          width={6048}
          height={4024}
          sizes="(max-width: 1024px) 100vw, 50vw"
          src="/about.jpg"
          alt="Marcel Bořánek"
          className="w-full max-w-xl object-cover grayscale"
        />

        <div className="max-w-2xl">
          <p className="uppercase tracking-[0.3em] text-sm text-black/40">
            O mně
          </p>

          <h2 className="mt-8 text-5xl font-light leading-tight">
            Preciznost.
            <br />
            Zkušenost.
            <br />
            Vášeň.
          </h2>

          <p className="mt-10 text-lg leading-relaxed text-black/70">
            Cyklistice se věnuji 18 let, z toho více než deset let stavím kola
            na míru. Každé kolo, které projde mýma rukama, dostává maximální
            péči a individuální přístup.
          </p>

          <p className="mt-6 text-lg leading-relaxed text-black/70">
            Mým cílem je jediné — aby tvoje kolo fungovalo dokonale.
          </p>

          <a
            href="/o-mne"
            className="mt-12 inline-block border-b border-black pb-2 uppercase tracking-[0.2em] text-sm"
          >
            Více o mně
          </a>
        </div>
      </section>
      <section id="servis" className="scroll-mt-24 bg-black text-white py-32 px-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-10">
            <div className="text-xs uppercase tracking-[0.3em] text-white/50 mb-6">
              OBJEDNÁVKA SERVISU
            </div>

            <h2 className="text-3xl md:text-5xl font-light leading-tight">
              Potřebuješ servis
              <br />
              nebo seřízení kola?
            </h2>

            <p className="mt-6 text-white/60 max-w-xl">
              Vyplň formulář a ozvu se ti s návrhem termínu a rozsahu servisu.
            </p>
          </div>

          <ServiceForm />
        </div>
      </section>
      <Footer />
    </main>
  );
}
