import { Route, Routes } from "react-router-dom";
import RutaProtegida from "@/components/layout/RutaProtegida";
import LayoutPrivado from "@/components/layout/LayoutPrivado";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import AbonadosPage from "@/pages/AbonadosPage";
import AbonadoDetallePage from "@/pages/AbonadoDetallePage";
import RegistrarPagoPage from "@/pages/RegistrarPagoPage";
import ImportarPage from "@/pages/ImportarPage";
import HistorialImportsPage from "@/pages/HistorialImportsPage";
import SucursalesPage from "@/pages/SucursalesPage";
import UsuariosPage from "@/pages/UsuariosPage";
import ConfiguracionPage from "@/pages/ConfiguracionPage";
import DescargaPublicaPage from "@/pages/DescargaPublicaPage";
import NotFoundPage from "@/pages/NotFoundPage";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/descarga" element={<DescargaPublicaPage />} />

      {/* Rutas protegidas con layout */}
      <Route element={<RutaProtegida />}>
        <Route element={<LayoutPrivado />}>
          {/* Solo ADMIN */}
          <Route element={<RutaProtegida soloAdmin />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/sucursales" element={<SucursalesPage />} />
            <Route path="/usuarios" element={<UsuariosPage />} />
            <Route path="/configuracion" element={<ConfiguracionPage />} />
          </Route>

          {/* Ambos roles */}
          <Route path="/abonados" element={<AbonadosPage />} />
          <Route path="/abonados/:id" element={<AbonadoDetallePage />} />
          <Route path="/abonados/:id/pago" element={<RegistrarPagoPage />} />
          <Route path="/importar" element={<ImportarPage />} />
          <Route path="/imports" element={<HistorialImportsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
