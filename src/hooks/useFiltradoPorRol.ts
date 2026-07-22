import { useAuth } from "@/context/AuthContext";

export function useFiltradoPorRol<T extends { sucursalId: string }>(datos: T[]): T[] {
  const { esAdmin, sucursalId } = useAuth();
  if (esAdmin) return datos;
  return datos.filter((item) => item.sucursalId === sucursalId);
}
