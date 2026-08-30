import { useState } from "react";
import Disclaimer from "./Disclaimer";
import Dashboard from "./pages/Dashboard";
import BrowseListings from "./pages/BrowseListings";
import CriteriaPage from "./pages/CriteriaPage";
import SourcesPage from "./pages/SourcesPage";

type Page = "dashboard" | "listings" | "criteria" | "sources";

const PAGES: { id: Page; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "listings", label: "Browse Listings" },
  { id: "criteria", label: "Criteria" },
  { id: "sources", label: "Sources" },
];

export default function App() {
  const [page, setPage] = useState<Page>("dashboard");

  return (
    <div className="app">
      <h1>Foreclosure / Auction Watcher</h1>
      <Disclaimer />
      <nav>
        {PAGES.map((entry) => (
          <button
            key={entry.id}
            className={page === entry.id ? "active" : undefined}
            onClick={() => setPage(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </nav>
      {page === "dashboard" && <Dashboard />}
      {page === "listings" && <BrowseListings />}
      {page === "criteria" && <CriteriaPage />}
      {page === "sources" && <SourcesPage />}
    </div>
  );
}
