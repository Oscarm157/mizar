import { redirect } from "next/navigation";

/** Dirección anterior del tablero. */
export default function Board() {
  redirect("/admin/leads/kanban");
}
