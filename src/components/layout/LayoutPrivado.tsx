import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import BottomNav from "@/components/layout/BottomNav";

export default function LayoutPrivado() {
  const [colapsada, setColapsada] = useState(false);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuMovilAbierto(false);
  }, [location.pathname]);

  return (
    <div className="flex h-screen overflow-hidden bg-fondo">
      <Sidebar
        colapsada={colapsada}
        onToggleColapsar={() => setColapsada((prev) => !prev)}
        abierta={menuMovilAbierto}
        onCerrar={() => setMenuMovilAbierto(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onAbrirMenu={() => setMenuMovilAbierto(true)} />
        <main className="flex-1 overflow-y-auto px-4 py-5 pb-20 lg:px-6 lg:pb-6">
          <Outlet />
        </main>
        <BottomNav />
      </div>
    </div>
  );
}
