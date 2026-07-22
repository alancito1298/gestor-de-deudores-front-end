import { useParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { abonados } from "@/data/mock";
import type { Abonado } from "@/types";

interface ResultadoAbonado {
  abonado: Abonado | undefined;
  accesoPermitido: boolean;
}

export function useAbonado(): ResultadoAbonado {
  const { id } = useParams();
  const { esAdmin, sucursalId } = useAuth();

  const abonado = abonados.find((a) => a.id === id);
  const accesoPermitido = !!abonado && (esAdmin || abonado.sucursalId === sucursalId);

  return { abonado, accesoPermitido };
}
