import { createHashRouter, RouterProvider } from "react-router-dom";

import { AuthGuard } from "@/components/auth-guard";
import { AppLayout } from "@/components/layout/app-layout";
import { Account } from "@/pages/account";
import { Administration } from "@/pages/administration";
import { CashRegister } from "@/pages/cash-register";
import { CloseCashRegister } from "@/pages/cash-register-close";
import { CashRegisterHistory } from "@/pages/cash-register-history";
import { OpenCashRegister } from "@/pages/cash-register-open";
import { CategoryList } from "@/pages/category";
import { ChangeUserPassword } from "@/pages/change-user-password";
import { Clients } from "@/pages/clients";
import { Dashboard } from "@/pages/dashboard";
import { InventoryMovements } from "@/pages/inventory-movements";
import { Login } from "@/pages/login";
import { Memberships } from "@/pages/memberships";
import { NotFoundPage } from "@/pages/not-found";
import { Plans } from "@/pages/plans";
import { Products } from "@/pages/products";
import { RouteErrorPage } from "@/pages/route-error";
import RoutinesPage from "@/pages/routines";
import { Sales } from "@/pages/sales";
import { MembershipPlanList } from "./pages/membership-plan";

const router = createHashRouter([
  {
    path: "/login",
    element: <Login />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/",
    element: (
      <AuthGuard>
        <AppLayout />
      </AuthGuard>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "cajas", element: <CashRegister /> },
      { path: "cajas/historial", element: <CashRegisterHistory /> },
      { path: "abrir", element: <OpenCashRegister /> },
      { path: "cerrar/:id", element: <CloseCashRegister /> },
      { path: "ventas", element: <Sales /> },
      { path: "membresias", element: <Memberships /> },
      { path: "clientes", element: <Clients /> },
      { path: "productos", element: <Products /> },
      { path: "productos/movimientos", element: <InventoryMovements /> },
      { path: "planes", element: <MembershipPlanList /> },
      { path: "administracion", element: <Administration /> },
      { path: "mi-cuenta", element: <Account /> },
      { path: "mi-cuenta/contrasena", element: <ChangeUserPassword /> },
      { path: "rutinas", element: <RoutinesPage /> },
      { path: "categorias", element: <CategoryList /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
