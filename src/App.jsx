import { useEffect, useState } from "react";
import Dashboard from "./pages/Dashboard";
import ResultsPage from "./pages/ResultsPage";
import Watchlist from "./components/Watchlist";
import AdminDestinations from "./pages/AdminDestinations";
import { fetchDestinations, fetchIntegrationStatus, searchTrips } from "./services/api";

const WATCHLIST_KEY = "trip-scout-watchlist";

function loadWatchlist() {
  try {
    return JSON.parse(window.localStorage.getItem(WATCHLIST_KEY) || "[]");
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState("dashboard");
  const [destinations, setDestinations] = useState([]);
  const [results, setResults] = useState([]);
  const [searchMeta, setSearchMeta] = useState({
    origin: "AUS",
    travelerCount: 2,
    tripLength: "5-days",
    customDays: 5,
    maxBudget: null,
    sortBy: "value",
    destinationStyle: "any",
  });
  const [watchlist, setWatchlist] = useState(loadWatchlist);
  const [integrationStatus, setIntegrationStatus] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function bootstrap() {
      try {
        const [destinationData, statusData] = await Promise.all([
          fetchDestinations(),
          fetchIntegrationStatus(),
        ]);
        setDestinations(destinationData);
        setIntegrationStatus(statusData);
      } catch (err) {
        setError("Unable to load Trip Scout data.");
      } finally {
        setIsLoading(false);
      }
    }

    bootstrap();
  }, []);

  useEffect(() => {
    window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
  }, [watchlist]);

  async function handleSearch(formValues) {
    setIsSearching(true);
    setError("");

    try {
      const response = await searchTrips(formValues);
      setResults(response.results);
      setSearchMeta({
        origin: response.origin,
        travelerCount: response.travelerCount,
        tripLength: response.tripLength,
        customDays: response.customDays,
        maxBudget: response.maxBudget,
        sortBy: response.sortBy,
        destinationStyle: response.destinationStyle,
      });
      setActiveView("results");
    } catch (err) {
      setError("Trip search failed. Check that the local server is running.");
    } finally {
      setIsSearching(false);
    }
  }

  function handleToggleWatchlist(result) {
    setWatchlist((current) => {
      const originKey = result.origin || searchMeta.origin;
      const exists = current.some((item) => item.id === result.id && item.origin === originKey);
      if (exists) {
        return current.filter((item) => !(item.id === result.id && item.origin === originKey));
      }

      return [
        ...current,
        {
          ...result,
          origin: originKey,
          savedAt: new Date().toISOString(),
        },
      ];
    });
  }

  async function refreshDestinations() {
    const destinationData = await fetchDestinations();
    setDestinations(destinationData);
  }

  const tabs = [
    { id: "dashboard", label: "Dashboard" },
    { id: "results", label: "Results" },
    { id: "watchlist", label: "Watchlist" },
    { id: "admin", label: "Admin Data" },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Trip Planning Assistant</p>
          <h1>Trip Scout</h1>
          <p className="subtle">
            Find strong trip timing and destination value before you spend time on booking sites.
          </p>
        </div>
        <div className="status-card">
          <span className="status-dot" />
          <div>
            <strong>Planning engine</strong>
            <p>{integrationStatus?.message || "Loading planning status..."}</p>
          </div>
        </div>
      </header>

      <nav className="tabbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeView === tab.id ? "tab active" : "tab"}
            onClick={() => setActiveView(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {error ? <div className="banner error">{error}</div> : null}
      {isLoading ? <div className="panel">Loading Trip Scout...</div> : null}

      {!isLoading && activeView === "dashboard" ? (
        <Dashboard
          destinations={destinations}
          onSearch={handleSearch}
          isSearching={isSearching}
        />
      ) : null}

      {!isLoading && activeView === "results" ? (
        <ResultsPage
          results={results}
          searchMeta={searchMeta}
          watchlist={watchlist}
          onToggleWatchlist={handleToggleWatchlist}
        />
      ) : null}

      {!isLoading && activeView === "watchlist" ? (
        <Watchlist watchlist={watchlist} onToggleWatchlist={handleToggleWatchlist} />
      ) : null}

      {!isLoading && activeView === "admin" ? (
        <AdminDestinations
          destinations={destinations}
          onSaved={refreshDestinations}
        />
      ) : null}
    </div>
  );
}
