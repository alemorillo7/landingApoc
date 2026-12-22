import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE_OUT, INTRO_DELAY } from "../motion.js";

const heroModules = [
  { name: "Stock", fromIdea: true },
  { name: "Ventas por vendedor", fromIdea: true },
  { name: "Presupuestos", fromIdea: true },
  { name: "Clientes", fromIdea: false },
  { name: "Finanzas", fromIdea: false },
  { name: "Reportes", fromIdea: false },
];

const heroBars = [38, 52, 45, 70, 62, 84, 76];

function Highlight({ children }) {
  return (
    <span className="bg-[linear-gradient(transparent_58%,rgba(157,187,162,0.75)_58%)] px-0.5">{children}</span>
  );
}

// Versión quieta del hero: se usa sin WebGL o cuando la persona pidió menos movimiento
export default function HeroSystem() {
  const reduce = useReducedMotion();
  const enter = (delay, y = 12) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay: INTRO_DELAY + delay, ease: EASE_OUT },
        };

  return (
    <figure className="relative mx-auto w-full max-w-[580px] lg:max-w-none">
      <div aria-hidden="true">
        {/* La idea, como llega */}
        <motion.div
          {...enter(0.2)}
          className="note-paper relative z-10 w-[92%] -rotate-[1.4deg] rounded-md px-5 pb-4 pt-3.5 text-tinta shadow-[0_22px_44px_-20px_rgba(0,0,0,0.75)] sm:w-[80%]"
        >
          <p className="text-[13px] font-medium text-gris">La idea</p>
          <p className="mt-1 text-[16px] font-medium leading-[28px] sm:text-[17px]">
            “Necesito <Highlight>controlar el stock</Highlight>, que <Highlight>cada vendedor cargue sus ventas</Highlight> y
            dejar de hacer <Highlight>presupuestos en papel</Highlight>.”
          </p>
        </motion.div>

        {/* Conector */}
        <motion.div
          initial={reduce ? false : { scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 0.4, delay: INTRO_DELAY + 0.55, ease: EASE_OUT }}
          className="ml-[22%] h-9 w-px origin-top bg-[repeating-linear-gradient(180deg,#9dbba2_0_4px,transparent_4px_8px)]"
        />

        {/* El sistema */}
        <motion.div
          {...enter(0.7, 16)}
          className="overflow-hidden rounded-xl border border-white/10 bg-grafito-800 shadow-[0_40px_80px_-32px_rgba(0,0,0,0.85)]"
        >
          <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="font-display flex h-6 w-6 items-center justify-center rounded-[5px] bg-verde text-[12px] text-white">
                A
              </span>
              <span className="text-[13px] font-semibold text-white">Sistema de gestión</span>
            </div>
            <span className="flex items-center gap-1.5 text-[12px] text-gris-claro">
              <span className="h-1.5 w-1.5 rounded-full bg-verde-300" />
              En línea
            </span>
          </div>

          <div className="grid sm:grid-cols-[158px_1fr]">
            <ul className="hidden border-r border-white/8 p-2.5 sm:block">
              {heroModules.map((module, index) => (
                <motion.li
                  key={module.name}
                  {...enter(0.95 + index * 0.08, 4)}
                  className={`flex items-center justify-between rounded-md px-2.5 py-2 text-[12.5px] ${
                    module.fromIdea ? "bg-white/[0.06] font-semibold text-white" : "text-gris-claro"
                  }`}
                >
                  {module.name}
                  {module.fromIdea && <span className="h-1.5 w-1.5 rounded-full bg-verde-300" />}
                </motion.li>
              ))}
            </ul>

            <div className="p-3.5 sm:p-4">
              <div className="flex flex-wrap gap-1.5 sm:hidden">
                {heroModules.slice(0, 4).map((module) => (
                  <span
                    key={module.name}
                    className={`rounded-md px-2 py-1 text-[11.5px] ${
                      module.fromIdea ? "bg-white/[0.07] font-semibold text-white" : "text-gris-claro"
                    }`}
                  >
                    {module.name}
                  </span>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-0 sm:grid-cols-3">
                {[
                  { label: "Stock valorizado", value: "USD 48.320" },
                  { label: "Ventas del mes", value: "312" },
                  { label: "Presupuestos hoy", value: "14" },
                ].map((kpi, index) => (
                  <motion.div
                    key={kpi.label}
                    {...enter(1.25 + index * 0.08, 6)}
                    className={`rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2.5 ${index === 2 ? "hidden sm:block" : ""}`}
                  >
                    <p className="text-[11px] text-gris-claro">{kpi.label}</p>
                    <p className="tabular mt-1 text-[15px] font-semibold text-white">{kpi.value}</p>
                  </motion.div>
                ))}
              </div>

              <motion.div {...enter(1.5, 6)} className="mt-2 rounded-lg border border-white/8 bg-white/[0.03] p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-gris-claro">Ventas por semana</p>
                  <p className="tabular text-[11px] font-semibold text-verde-300">+18%</p>
                </div>
                <div className="mt-3 flex h-16 items-end gap-1.5">
                  {heroBars.map((height, index) => (
                    <motion.span
                      key={index}
                      initial={reduce ? false : { scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.5, delay: INTRO_DELAY + 1.6 + index * 0.05, ease: EASE_OUT }}
                      style={{ height: `${height}%` }}
                      className={`flex-1 origin-bottom rounded-[3px] ${
                        index === heroBars.length - 2 ? "bg-verde-300" : "bg-verde"
                      }`}
                    />
                  ))}
                </div>
              </motion.div>

              <motion.ul {...enter(1.7, 6)} className="mt-2 hidden divide-y divide-white/6 text-[12px] sm:block">
                {[
                  ["M. Gómez", "Kit de embrague", "USD 186"],
                  ["L. Pereyra", "Juego de pastillas", "USD 74"],
                ].map(([seller, item, total]) => (
                  <li key={seller} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-white">{seller}</span>
                    <span className="flex-1 truncate text-gris-claro">{item}</span>
                    <span className="tabular text-white">{total}</span>
                  </li>
                ))}
              </motion.ul>
            </div>
          </div>
        </motion.div>
      </div>
      <figcaption className="mt-3 text-right text-[12px] text-gris-claro/80">
        Ilustración: una idea convertida en un sistema a medida.
      </figcaption>
    </figure>
  );
}
