import { useEffect, useState } from "react";
import { intlLocale } from "@/lib/i18n";

// Os enfeites dos temas de computador (Vidro e Colina): uma barra de tarefas com relógio no pé da
// tela e, no Colina, a paisagem atrás da página. Não pegam clique; o CSS mora no de cada tema.

/** A hora certa, que vira junto com o minuto. */
function useClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      timer = setTimeout(
        () => {
          setNow(new Date());
          wait();
        },
        60_000 - (Date.now() % 60_000),
      );
    };
    wait();
    return () => clearTimeout(timer);
  }, []);
  return now;
}

function Taskbar({ start }: { start: string }) {
  const now = useClock();
  return (
    <div aria-hidden data-testid="theme-taskbar" className="zm-taskbar">
      <span className="zm-taskbar-start">{start}</span>
      <span className="zm-taskbar-clock">
        {now.toLocaleTimeString(intlLocale(), { hour: "2-digit", minute: "2-digit" })}
      </span>
    </div>
  );
}

export function Vidro() {
  return <Taskbar start="Z" />;
}

export function Colina() {
  return (
    <>
      <svg
        aria-hidden
        className="zm-clouds"
        viewBox="0 0 1200 240"
        preserveAspectRatio="xMidYMin slice"
      >
        <path d="M90 92c10-30 52-34 68-12 22-20 62-6 62 20 30-2 40 30 12 34H84c-34-4-28-44 6-42Z" />
        <path d="M842 62c12-34 64-36 80-8 26-16 60 2 58 28 34-2 42 34 10 38H838c-40-4-34-56 4-58Z" />
        <path d="M520 168c8-20 38-22 48-6 16-10 38 0 38 18 22 0 26 22 6 24H518c-24-2-22-34 2-36Z" />
      </svg>
      <svg aria-hidden className="zm-hills" viewBox="0 0 1200 300" preserveAspectRatio="none">
        <path className="zm-hills-far" d="M0 170Q260 70 560 150T1200 90V300H0Z" />
        <path className="zm-hills-near" d="M0 120Q340 60 700 190T1200 220V300H0Z" />
      </svg>
      <Taskbar start="zerômetro" />
    </>
  );
}
