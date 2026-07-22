import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

interface RutaProtegidaProps {
  soloAdmin?: boolean;
}

export default function RutaProtegida({ soloAdmin = false }: RutaProtegidaProps) {
  const { usuario, esAdmin, cargando } = useAuth();

  if (cargando) return null;

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (soloAdmin && !esAdmin) {
    return <Navigate to="/abonados" replace />;
  }

  return <Outlet />;
}
