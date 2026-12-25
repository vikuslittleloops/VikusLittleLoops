import { Route, Routes, useParams } from "react-router-dom";
import { AuthProvider } from "@/admin/context/AuthContext";
import ProtectedRoute from "@/admin/components/ProtectedRoute";
import AdminLayout from "@/admin/components/AdminLayout";
import { Button, EmptyState, Messages, PageTitle } from "@/admin/components/AdminUI";
import Login from "@/admin/pages/Login";
import Dashboard from "@/admin/pages/Dashboard";
import Products from "@/admin/pages/Products";
import ProductForm from "@/admin/pages/ProductForm";
import Categories from "@/admin/pages/Categories";
import Coupons from "@/admin/pages/Coupons";
import CustomOrders from "@/admin/pages/CustomOrders";
import Orders from "@/admin/pages/Orders";
import Customers from "@/admin/pages/Customers";
import Reviews from "@/admin/pages/Reviews";
import Homepage from "@/admin/pages/Homepage";
import SiteContent from "@/admin/pages/SiteContent";
import { savedTheme, setTheme } from "@/admin/theme";
import "@/admin/admin.css";

setTheme(savedTheme()); // the /admin page has done this already, a development server hasn't

// Each product gets its own fresh form.
const EditProduct = () => { const { slug } = useParams(); return <ProductForm key={slug} slug={slug} />; };

const NotFound = () => (
  <>
    <PageTitle title="Page not found" />
    <EmptyState text="There is no such page in the admin."><Button to="/admin">Go to the dashboard</Button></EmptyState>
  </>
);

export default function AdminApp() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:slug/edit" element={<EditProduct />} />
            <Route path="categories" element={<Categories />} />
            <Route path="coupons" element={<Coupons />} />
            <Route path="custom-orders" element={<CustomOrders />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="homepage" element={<Homepage />} />
            <Route path="site-content" element={<SiteContent />} />
            <Route path="orders" element={<Orders />} />
            <Route path="customers" element={<Customers />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
      <Messages />
    </AuthProvider>
  );
}
