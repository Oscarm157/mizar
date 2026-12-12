"use client";

import dynamic from "next/dynamic";

// El chat (y react-markdown) se carga aparte del bundle inicial: la página
// pinta rápido en celular y el widget llega después.
const ChatWidget = dynamic(() => import("./ChatWidget"), { ssr: false });

export default function ChatMount() {
  return <ChatWidget />;
}
