import { useMemo, useState } from "react";

type Direccion = "asc" | "desc";

interface ResultadoOrdenamiento<T> {
  datosOrdenados: T[];
  columnaOrden: string | null;
  direccion: Direccion;
  ordenarPor: (columna: string) => void;
}

function obtenerValor<T>(item: T, columna: string): unknown {
  return (item as Record<string, unknown>)[columna];
}

export function useOrdenamiento<T>(datos: T[]): ResultadoOrdenamiento<T> {
  const [columnaOrden, setColumnaOrden] = useState<string | null>(null);
  const [direccion, setDireccion] = useState<Direccion>("asc");

  function ordenarPor(columna: string): void {
    if (columna === columnaOrden) {
      setDireccion((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setColumnaOrden(columna);
      setDireccion("asc");
    }
  }

  const datosOrdenados = useMemo(() => {
    if (!columnaOrden) return datos;

    return [...datos].sort((a, b) => {
      const valorA = obtenerValor(a, columnaOrden);
      const valorB = obtenerValor(b, columnaOrden);

      if (valorA == null && valorB == null) return 0;
      if (valorA == null) return direccion === "asc" ? -1 : 1;
      if (valorB == null) return direccion === "asc" ? 1 : -1;

      if (typeof valorA === "number" && typeof valorB === "number") {
        return direccion === "asc" ? valorA - valorB : valorB - valorA;
      }

      const strA = String(valorA).toLowerCase();
      const strB = String(valorB).toLowerCase();
      if (strA < strB) return direccion === "asc" ? -1 : 1;
      if (strA > strB) return direccion === "asc" ? 1 : -1;
      return 0;
    });
  }, [datos, columnaOrden, direccion]);

  return { datosOrdenados, columnaOrden, direccion, ordenarPor };
}
