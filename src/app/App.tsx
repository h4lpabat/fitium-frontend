import {
  createHashRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";

import { AuthGuard } from "@/features/auth/components/auth-guard";
import { ConnectedAppLayout } from "@/app/layout/connected-app-layout";
import { Account } from "@/features/account/pages/account-page";
import { CashRegister } from "@/features/cash-register/pages/cash-register-status-page";
import { CloseCashRegister } from "@/features/cash-register/pages/close-cash-register-page";
import { CashRegisterHistory } from "@/features/cash-register/pages/cash-register-history-page";
import { OpenCashRegister } from "@/features/cash-register/pages/open-cash-register-page";
import { CategoryList } from "@/features/categories/pages/category-list-page";
import { ChangeUserPassword } from "@/features/account/pages/change-user-password-page";
import { CustomerList } from "@/features/customers/pages/customer-list-page";
import { CustomerDetail } from "@/features/customers/pages/customer-detail-page";
import { Dashboard } from "@/features/dashboard";
import { InventoryMovements } from "@/features/inventory/pages/inventory-movements-page";
import { ForgotPasswordPage } from "@/features/auth/pages/forgot-password-page";
import { Login } from "@/features/auth/pages/login-page";
import { ResetPasswordPage } from "@/features/auth/pages/reset-password-page";
import { CurrentMembershipsPage } from "@/features/memberships/pages/current-memberships-page";
import { ExpiredMembershipsPage } from "@/features/memberships/pages/expired-memberships-page";
import { ExpiringMembershipsPage } from "@/features/memberships/pages/expiring-memberships-page";
import { NotFoundPage } from "@/app/pages/not-found";
import { Products } from "@/features/products/pages/products-page";
import { RouteErrorPage } from "@/app/pages/route-error";
import { CancelSalePage } from "@/features/sales/pages/cancel-sale-page";
import { ChargeSalePage } from "@/features/sales/pages/charge-sale-page";
import { NewSalePage } from "@/features/sales/pages/new-sale-page";
import { RegisterPaymentPage } from "@/features/sales/pages/register-payment-page";
import { SaleConfirmationPage } from "@/features/sales/pages/sale-confirmation-page";
import { SaleDetailPage } from "@/features/sales/pages/sale-detail-page";
import { SalesListPage } from "@/features/sales/pages/sales-list-page";
import { MembershipPlanList } from "@/features/membership-plans/pages/membership-plan-list-page";

const router = createHashRouter([
  {
    path: "/login",
    element: <Login />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/olvide-contrasena",
    element: <ForgotPasswordPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/restablecer-contrasena",
    element: <ResetPasswordPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/",
    element: (
      <AuthGuard>
        <ConnectedAppLayout />
      </AuthGuard>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "cajas", element: <CashRegister /> },
      { path: "cajas/historial", element: <CashRegisterHistory /> },
      { path: "abrir", element: <OpenCashRegister /> },
      { path: "cerrar/:id", element: <CloseCashRegister /> },
      { path: "ventas", element: <SalesListPage /> },
      { path: "ventas/nueva", element: <NewSalePage /> },
      { path: "ventas/nueva/cobrar", element: <ChargeSalePage /> },
      { path: "ventas/:id/confirmacion", element: <SaleConfirmationPage /> },
      { path: "ventas/:id", element: <SaleDetailPage /> },
      { path: "ventas/:id/anular", element: <CancelSalePage /> },
      { path: "ventas/:id/abono", element: <RegisterPaymentPage /> },
      {
        path: "membresias",
        element: <Navigate to="/membresias/vigentes" replace />,
      },
      {
        path: "membresias/vigentes",
        element: <CurrentMembershipsPage />,
      },
      {
        path: "membresias/por-vencer",
        element: <ExpiringMembershipsPage />,
      },
      {
        path: "membresias/vencidas",
        element: <ExpiredMembershipsPage />,
      },
      { path: "clientes", element: <CustomerList /> },
      { path: "clientes/:id", element: <CustomerDetail /> },
      { path: "productos", element: <Products /> },
      { path: "productos/movimientos", element: <InventoryMovements /> },
      { path: "planes", element: <MembershipPlanList /> },
      { path: "mi-cuenta", element: <Account /> },
      { path: "mi-cuenta/contrasena", element: <ChangeUserPassword /> },
      { path: "categorias", element: <CategoryList /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
