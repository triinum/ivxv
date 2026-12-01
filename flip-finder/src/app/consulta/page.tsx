import { redirect } from "next/navigation";

/** CasaValidator uses /consulta for Spanish Catastro — we keep Italy at /otsi. */
export default function ConsultaRedirectPage() {
  redirect("/otsi");
}
