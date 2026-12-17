// Dateinamen für src/weiterleitung.11ty.js: "seiten" + je Anfangsbuchstaben-Paar der alten Artikel-slugs
import { weiterleitungDaten } from "../_lib/render.js";
export default () => ["seiten", ...Object.keys(weiterleitungDaten().teile).sort()];
