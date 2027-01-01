import { useState } from "react";
import { useTranslation } from "react-i18next";

// O rodapé do Página Pessoal: "em construção" piscando e um contador de visitas. O contador é de
// verdade, mas só deste navegador: soma uma visita por aba aberta.

const VISITS = "zerometro:visits";

function countVisit(): number {
  try {
    const visits = Number(localStorage.getItem(VISITS)) || 0;
    if (visits > 0 && sessionStorage.getItem(VISITS)) return visits;
    sessionStorage.setItem(VISITS, "1");
    localStorage.setItem(VISITS, String(visits + 1));
    return visits + 1;
  } catch {
    return 1; // sem armazenamento, toda visita é a primeira
  }
}

export function PaginaPessoal() {
  const { t } = useTranslation("common");
  const [visits] = useState(countVisit);
  return (
    <div aria-hidden data-testid="theme-homepage" className="zm-homepage">
      <span className="zm-homepage-work">🚧 {t("homepage.work")}</span>
      <span className="zm-homepage-counter">
        {t("homepage.visits")}
        <span className="zm-homepage-digits">{String(visits).padStart(6, "0")}</span>
      </span>
    </div>
  );
}
