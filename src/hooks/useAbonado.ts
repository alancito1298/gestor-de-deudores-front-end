import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiGet, ApiError } from "@/lib/api";
import type { Abonado } from "@/types";

interface ResultadoAbonado {
  abonado: Abonado | undefined;
  cargando: boolean;
  accesoPermitido: boolean;
  recargar: () => void;
}

export function useAbonado(): ResultadoAbonado {
  const { id } = useParams();
  const [abonado, setAbonado] = useState<Abonado | undefined>(undefined);
  const [cargando, setCargando] = useState(true);
  const [accesoPermitido, setAccesoPermitido] = useState(false);
  const [version, setVersion] = useState(0);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!id) {
      setAbonado(undefined);
      setAccesoPermitido(false);
      setCargando(false);
      return;
    }

    let cancelado = false;
    setCargando(true);

    apiGet<Abonado>(`/abonados/${id}`)
      .then((data) => {
        if (cancelado) return;
        setAbonado(data);
        setAccesoPermitido(true);
      })
      .catch((err: unknown) => {
        if (cancelado) return;
        setAbonado(undefined);
        setAccesoPermitido(false);
        if (!(err instanceof ApiError)) throw err;
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [id, version]);

  return { abonado, cargando, accesoPermitido, recargar };
}
