import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getCaseStudyById } from "../siteData.js";
import { PANELS, clamp01, isWithin } from "./timeline.js";

const CASES = ["starck", "trip-brasil", "ramayo-propiedades"].map(getCaseStudyById);

const STORY = [
  {
    id: "papers",
    title: "Primero juntamos lo que hoy está suelto.",
    text: "Remitos, planillas, chats de WhatsApp y lo que alguien se acuerda de memoria. Nos sentamos con vos y relevamos cómo trabaja tu empresa de verdad.",
  },
  {
    id: "modules",
    title: "Cada parte del negocio pasa a ser un módulo.",
    text: "Stock, ventas, presupuestos, clientes, finanzas, reportes. Armamos los que tu empresa usa, con tus reglas y tus palabras.",
  },
  {
    id: "system",
    title: "Y todo encastra en un solo sistema.",
    text: "El dato se carga una vez y lo ve quien lo necesita. Estos ya los construimos.",
  },
];

function supportsScene() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

function panelAt(p) {
  if (isWithin(p, PANELS.hero)) return "hero";
  const beat = STORY.find(({ id }) => isWithin(p, PANELS[id]));
  if (beat) return beat.id;
  const screen = PANELS.screens.findIndex((range) => isWithin(p, range));
  return screen >= 0 ? CASES[screen].id : null;
}

function Panel({ active, children }) {
  return (
    <div
      inert={!active}
      className={`absolute inset-x-0 bottom-24 px-4 transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] md:px-10 lg:bottom-auto lg:top-1/2 ${
        active ? "opacity-100 delay-150 duration-500 lg:-translate-y-1/2" : "pointer-events-none translate-y-4 duration-150 opacity-0 lg:-translate-y-[calc(50%-1rem)]"
      }`}
    >
      <div className="mx-auto max-w-7xl">
        <div className="lg:max-w-[25rem]">{children}</div>
      </div>
    </div>
  );
}

const panelTitle =
  "font-display text-[clamp(1.6rem,1.1rem+1.9vw,2.6rem)] leading-[1.08] text-white";
const panelText = "mt-4 max-w-[42ch] text-[15.5px] leading-7 text-gris-claro md:text-[17px]";

function CasePanel({ study, active }) {
  return (
    <Panel active={active}>
      <h2 className={panelTitle}>{study.client}</h2>
      <p className={panelText}>{study.clientSummary}</p>
      <ul className="mt-5 hidden flex-col gap-2 text-[15px] text-white sm:flex">
        {study.metrics.slice(0, 3).map((metric) => (
          <li key={metric} className="border-t border-white/10 pt-2">
            {metric}
          </li>
        ))}
      </ul>
      <Link
        to={`/proyectos/${study.id}`}
        className="mt-4 inline-flex min-h-10 items-center text-[15px] font-semibold text-verde-300 underline decoration-verde-300/40 underline-offset-4 transition-colors duration-150 hover:text-white"
      >
        Ver cómo lo hicimos
      </Link>
    </Panel>
  );
}

/**
 * Hero en 3D controlado por el scroll: los papeles sueltos de una empresa se ordenan,
 * se vuelven módulos y terminan siendo un sistema real de un cliente.
 * `children` es el texto del hero; `fallback`, lo que se ve sin WebGL o con movimiento reducido.
 */
export default function SystemStage({ children, fallback }) {
  const [enabled, setEnabled] = useState(supportsScene);
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState("hero");
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const heroRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const heroText = heroRef.current;
    const listeners = new AbortController();
    const { signal } = listeners;
    let scene = null;
    let visible = true;
    let pendingScroll = 0;

    const readScroll = () => {
      pendingScroll = 0;
      const { top, height } = section.getBoundingClientRect();
      const p = clamp01(-top / Math.max(1, height - window.innerHeight));
      scene?.setTarget(p);
    };
    const onScroll = () => {
      pendingScroll ||= requestAnimationFrame(readScroll);
    };
    const resize = () => scene?.resize(heroText.offsetTop + heroText.offsetHeight);
    const syncRunning = () => scene?.setRunning(visible && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncRunning();
    });
    const resizer = new ResizeObserver(() => {
      resize();
      onScroll();
    });

    import("./scene.js")
      .then(({ createScene }) =>
        createScene(canvas, {
          screenUrls: CASES.map((study) => encodeURI(study.image)),
          compact: window.innerWidth < 960,
          signal,
          onProgress: (p) => setPanel(panelAt(p)),
        }),
      )
      .then((created) => {
        if (!created) return;
        if (signal.aborted) {
          created.dispose();
          return;
        }
        scene = created;
        resize();
        readScroll();
        syncRunning();
        setReady(true);
      })
      .catch((error) => {
        if (signal.aborted) return;
        console.error("No se pudo montar la escena 3D:", error);
        setEnabled(false);
      });

    window.addEventListener("scroll", onScroll, { passive: true, signal });
    document.addEventListener("visibilitychange", syncRunning, { signal });
    if (window.matchMedia("(hover: hover)").matches) {
      section.addEventListener(
        "pointermove",
        ({ clientX, clientY }) =>
          scene?.setPointer((clientX / window.innerWidth) * 2 - 1, 1 - (clientY / window.innerHeight) * 2),
        { passive: true, signal },
      );
      section.addEventListener("pointerleave", () => scene?.setPointer(null), { signal });
    }
    observer.observe(section);
    resizer.observe(canvas);
    resizer.observe(heroText);

    return () => {
      listeners.abort();
      cancelAnimationFrame(pendingScroll);
      observer.disconnect();
      resizer.disconnect();
      scene?.dispose();
    };
  }, [enabled]);

  if (!enabled) {
    return (
      <section id="inicio" className="bg-grafito px-4 pb-16 pt-28 md:px-10 md:pb-24 md:pt-36">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>{children}</div>
          {fallback}
        </div>
      </section>
    );
  }

  return (
    <section id="inicio" ref={sectionRef} className="relative h-[620vh] bg-grafito lg:h-[720vh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ease-out ${ready ? "opacity-100" : "opacity-0"}`}
        />

        <div
          ref={heroRef}
          inert={panel !== "hero"}
          className={`absolute inset-x-0 top-0 px-4 pt-24 transition-[opacity,transform] duration-200 ease-out md:px-10 lg:flex lg:h-full lg:items-center lg:pt-16 ${
            panel === "hero" ? "opacity-100" : "pointer-events-none -translate-y-6 opacity-0"
          }`}
        >
          <div className="mx-auto w-full max-w-7xl">
            <div className="lg:max-w-[33rem] xl:max-w-[36rem]">{children}</div>
          </div>
        </div>

        {STORY.map((beat) => (
          <Panel key={beat.id} active={panel === beat.id}>
            <h2 className={panelTitle}>{beat.title}</h2>
            <p className={panelText}>{beat.text}</p>
          </Panel>
        ))}
        {CASES.map((study) => (
          <CasePanel key={study.id} study={study} active={panel === study.id} />
        ))}
      </div>
    </section>
  );
}
