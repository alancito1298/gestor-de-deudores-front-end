import { useEffect, useMemo, useState } from "react";

interface ResultadoPaginacion<T> {
  datosPagina: T[];
  paginaActual: number;
  totalPaginas: number;
  totalItems: number;
  itemsPorPagina: number;
  setPaginaActual: (pagina: number) => void;
  setItemsPorPagina: (cantidad: number) => void;
  desde: number;
  hasta: number;
}

export function usePaginacion<T>(
  datos: T[],
  itemsPorPaginaInicial = 20
): ResultadoPaginacion<T> {
  const [paginaActual, setPaginaActual] = useState(1);
  const [itemsPorPagina, setItemsPorPagina] = useState(itemsPorPaginaInicial);

  const totalItems = datos.length;
  const totalPaginas = Math.max(1, Math.ceil(totalItems / itemsPorPagina));

  useEffect(() => {
    if (paginaActual > totalPaginas) {
      setPaginaActual(totalPaginas);
    }
  }, [paginaActual, totalPaginas]);

  const datosPagina = useMemo(() => {
    const inicio = (paginaActual - 1) * itemsPorPagina;
    return datos.slice(inicio, inicio + itemsPorPagina);
  }, [datos, paginaActual, itemsPorPagina]);

  const desde = totalItems === 0 ? 0 : (paginaActual - 1) * itemsPorPagina + 1;
  const hasta = Math.min(paginaActual * itemsPorPagina, totalItems);

  return {
    datosPagina,
    paginaActual,
    totalPaginas,
    totalItems,
    itemsPorPagina,
    setPaginaActual,
    setItemsPorPagina: (cantidad: number) => {
      setItemsPorPagina(cantidad);
      setPaginaActual(1);
    },
    desde,
    hasta,
  };
}
