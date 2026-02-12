import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import AdminPage from "./pages/AdminPage";
import CreateListingPage from "./pages/CreateListingPage";
import LandingPage from "./pages/LandingPage";
import MarketplacePage from "./pages/MarketplacePage";
import MyListingsPage from "./pages/MyListingsPage";
import PortfolioPage from "./pages/PortfolioPage";
import PropertyDetailsPage from "./pages/PropertyDetailsPage";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/property/:id" element={<PropertyDetailsPage />} />
        <Route path="/create" element={<CreateListingPage />} />
        <Route path="/portfolio" element={<PortfolioPage />} />
        <Route path="/my-listings" element={<MyListingsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
