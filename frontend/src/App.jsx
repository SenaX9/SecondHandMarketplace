import { Navigate, Route, Routes } from "react-router";
import AdminRoute from "./components/admin/AdminRoute";
import AdminLayout from "./layouts/AdminLayout";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminEscrow from "./pages/admin/AdminEscrow";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminCategories from "./pages/admin/AdminCategories";



import CategoryProducts from "./pages/CategoryProducts";
import ProductDetail from "./pages/ProductDetail";
import CustomerLogin from "./pages/CustomerLogin";
import EditProfile from "./pages/EditProfile";
import ApplySeller from "./pages/ApplySeller";
import VerifyEmail from "./pages/VerifyEmail";
import Register from "./pages/Register";
import MyTransactions from "./pages/MyTransactions";
import MySales from "./pages/MySales";
import MyPurchases from "./pages/MyPurchases";
import MyListings from "./pages/MyListings";
import Home from "./pages/Home";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<CustomerLogin />} />
      <Route path="/profile/edit" element={<EditProfile />} />
      <Route path="/register" element={<Register />} />
      <Route path="/seller/apply" element={<ApplySeller />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/my-transactions" element={<MyTransactions />} />

      <Route path="/products/:productId" element={<ProductDetail />} />
      <Route path="/my-sales" element={<MySales />} />
      <Route path="/my-purchases" element={<MyPurchases />} />
      <Route path="/my-listings" element={<MyListings />} />
      <Route
        path="/categories/:categoryId"
        element={<CategoryProducts />}
      />

      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverview />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="escrow" element={<AdminEscrow />} />
          <Route path="categories" element={<AdminCategories />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
