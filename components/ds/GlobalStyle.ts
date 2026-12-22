import { createGlobalStyle } from "styled-components";
import { color, font } from "./tokens";

/** Base du site : police, couleurs et contour de focus. */
export const GlobalStyle = createGlobalStyle`
  /* « html body » : passe devant le fond dégradé que l'administration garde encore. */
  html body {
    background: ${color.surface};
    color: ${color.ink};
    font: 400 17px/1.55 ${font.body};
    -webkit-text-size-adjust: 100%;
  }

  /* Une section sombre redéfinit --focus pour que le contour reste visible. */
  :focus-visible {
    outline: 3px solid var(--focus, ${color.primary});
    outline-offset: 3px;
  }
`;
