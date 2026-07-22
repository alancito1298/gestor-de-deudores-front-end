import { NavLink } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { NAV_ITEMS } from "@/components/layout/navItems";

export default function BottomNav() {
  const { esAdmin } = useAuth();
  const items = NAV_ITEMS.filter((item) => !item.soloAdmin || esAdmin);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-border bg-surface lg:hidden">
      {items.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
              isActive ? "text-primary" : "text-muted"
            }`
          }
        >
          <item.icon size={19} />
          <span className="truncate">{item.labelCorto}</span>
        </NavLink>
      ))}
    </nav>
  );
}
