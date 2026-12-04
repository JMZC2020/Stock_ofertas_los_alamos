import { useState } from "react";
import React from "react";
import DashboardPage from "./DashboardPage";
import ProductosPage from "./ProductosPage";
import VentasPage from "./VentasPage";
import ProveedorPage from "./ProveedorPage";
import AlertasPage from "./AlertasPage";
import ClasificacionPage from "./ClasificacionPage";
import NotificationBell from "../components/NotificationBell";
import UserMenu from "../components/UserMenu";
import ThemeToggle from "../components/ThemeToggle";

type NavItem = "dashboard" | "productos" | "ventas" | "proveedor" | "alertas" | "clasificacion";

interface Props {
  onLogout: () => void;
}

const navItems: { id: NavItem; label: string; icon: React.ReactNode }[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: <i className="bx bxs-dashboard text-[1.35rem]" aria-hidden="true" />,
  },
  {
    id: "productos",
    label: "Productos",
    icon: <i className="bx bxs-shopping-bag-alt text-[1.35rem]" aria-hidden="true" />,
  },
  {
    id: "ventas",
    label: "Ventas",
    icon: <i className="bx bxs-cart text-[1.35rem]" aria-hidden="true" />,
  },
  {
    id: "proveedor",
    label: "Proveedor",
    icon: <i className="bx bxs-truck text-[1.35rem]" aria-hidden="true" />,
  },
  {
    id: "alertas",
    label: "Alertas",
    icon: <i className="bx bxs-bell-ring text-[1.35rem]" aria-hidden="true" />,
  },
  {
    id: "clasificacion",
    label: "Clasificación",
    icon: <i className="bx bxs-doughnut-chart text-[1.35rem]" aria-hidden="true" />,
  },
];

export default function DashboardLayout({ onLogout }: Props) {
  const [active, setActive] = useState<NavItem>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const renderPage = () => {
    switch (active) {
      case "dashboard": return <DashboardPage />;
      case "productos": return <ProductosPage />;
      case "ventas": return <VentasPage />;
      case "proveedor": return <ProveedorPage />;
      case "alertas": return <AlertasPage />;
      case "clasificacion": return <ClasificacionPage />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-(color:--bg)">
      {/* Sidebar */}
      <aside
        className={`flex flex-col bg-(color:--sidebar) transition-all duration-300 ${sidebarOpen ? "w-56" : "w-16"} shrink-0`}
        style={{ zIndex: 20 }}
      >
        {/* Brand area */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-(color:--text)/10">
          {sidebarOpen && (
            <div className="overflow-hidden">
              <div className="text-(color:--text) font-700 text-sm leading-tight truncate" style={{ fontWeight: 700 }}>Oferta de los</div>
              <div className="text-(color:--text-2) text-xs truncate">Alamos</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActive(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-all group relative ${
                active === item.id
                  ? "bg-(color:--text)/10 text-(color:--text)"
                  : "text-(color:--text-2) hover:bg-(color:--text)/5 hover:text-(color:--text)"
              }`}
            >
              {active === item.id && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-0.5 rounded-r bg-(color:--text)" />
              )}
              <span className="shrink-0">{item.icon}</span>
              {sidebarOpen && (
                <span className="font-500 truncate" style={{ fontWeight: 500 }}>{item.label}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Footer */}
        {sidebarOpen && (
          <div className="px-4 py-4 border-t border-(color:--text)/10">
            <div className="flex gap-3 text-xs text-(color:--text-2)/60">
              <button className="hover:text-(color:--text-2) transition">Contacto</button>
              <span>·</span>
              <button className="hover:text-(color:--text-2) transition">Redes</button>
            </div>
          </div>
        )}
      </aside>

      {/* Main */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center justify-between px-5 h-14 bg-(color:--sidebar) border-b border-(color:--text)/10 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label={sidebarOpen ? "Ocultar menú" : "Mostrar menú"}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-(color:--text-2) hover:text-(color:--text) hover:bg-(color:--text)/10 transition"
            >
              <i className="bx bx-menu text-2xl" aria-hidden="true" />
            </button>
            <span className="text-(color:--text) font-600 text-sm" style={{ fontWeight: 600 }}>
              Oferta de los Alamos
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Notificaciones: alertas reales de stock y vencimiento */}
            <ThemeToggle />
            <NotificationBell refreshKey={active} onVerTodas={() => setActive("alertas")} />

            {/* Usuario: nombre y foto reales, edición de perfil */}
            <UserMenu onLogout={onLogout} />

            <button
              onClick={onLogout}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-(color:--text-2) hover:text-(color:--danger) hover:bg-(color:--text)/10 transition"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <i className="bx bx-power-off bx-burst-hover text-xl" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}