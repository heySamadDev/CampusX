import { Outlet } from "react-router";
import Navbar from "../components/layout/Navbar";

function MainLayout() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />
      
      <Outlet />
    </div>
  );
}

export default MainLayout;
