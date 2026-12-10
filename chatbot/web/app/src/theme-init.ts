// Avant le premier rendu : thème choisi (navigateur), sinon sombre sur ordinateur et clair sur téléphone.
import { initialTheme } from "./theme";
document.documentElement.dataset.theme = initialTheme();
