// Liens avec les autres applis santé (module commun src/lib/liens.js, HTML échappé généré par le module).
import { section, constellation, piedApps } from "../lib/liens.js";

export function LiensSection({ ancre }) {
  const html = section(ancre);
  return html ? <div className="clr-liens" dangerouslySetInnerHTML={{ __html: html }} /> : null;
}
export function Constellation({ from }) {
  const html = constellation(from);
  return html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : null;
}
export function PiedApps({ from }) {
  const html = piedApps(from);
  return html ? <div className="w-full" dangerouslySetInnerHTML={{ __html: html }} /> : null;
}
