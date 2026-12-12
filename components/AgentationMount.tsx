"use client";

import { Agentation } from "agentation";

// Se monta solo cuando NEXT_PUBLIC_AGENTATION=1 (preview/anotacion).
// Va con flag y no atado a NODE_ENV porque en este VPS servimos el build de
// produccion (next dev no hidrata por IP), y agentation por default solo
// aparece en development.
export default function AgentationMount() {
  if (process.env.NEXT_PUBLIC_AGENTATION !== "1") return null;
  return <Agentation endpoint="http://localhost:4747" />;
}
