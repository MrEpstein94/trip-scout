import { useMemo, useState } from "react";
import TripCard from "../components/TripCard";
import CompareDestinations from "../components/CompareDestinations";

export default function ResultsPage({ results, searchMeta, watchlist, onToggleWatchlist }) {
  const [compareIds, setCompareIds] = useState([]);

  const comparedResults = useMemo(
    () => results.filter((result) => compareIds.includes(result.id)),
    [compareIds, results]
  );

  function toggleCompare(id) {
    setCompareIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(-4)
    );
  }

  if (!results.length) {
    return (
      <section className="panel empty-state">
        <p className="eyebrow">No matches yet</p>
        <h2>Nothing fits the current search.</h2>
        <p className="subtle">
          Try removing the budget cap, switching the destination style, or using a broader region like
          Mexico, Europe, or Florida.
        </p>
      </section>
    );
  }

  const styleLabel =
    searchMeta.destinationStyle && searchMeta.destinationStyle !== "any"
      ? `${searchMeta.destinationStyle} trips`
      : "all trip styles";
  const budgetLabel = searchMeta.maxBudget ? ` under $${searchMeta.maxBudget}` : "";
  const sortLabel =
    searchMeta.sortBy === "price"
      ? "lowest estimated price"
      : searchMeta.sortBy === "weather"
        ? "weather alignment"
        : "best overall value";

  return (
    <section className="results-layout">
      <div className="panel section-header">
        <div>
          <p className="eyebrow">Results</p>
          <h2>
            {results.length} options from {searchMeta.origin} for {searchMeta.travelerCount} traveler
            {searchMeta.travelerCount > 1 ? "s" : ""}
          </h2>
          <p className="subtle">
            Showing {styleLabel}
            {budgetLabel}. Sorted by {sortLabel}.
          </p>
        </div>
        <p className="subtle">
          Each card explains why that destination is a strong fit, not just the headline price.
        </p>
      </div>

      <CompareDestinations comparedResults={comparedResults} />

      <div className="trip-grid">
        {results.map((result) => {
          const saved = watchlist.some((item) => item.id === result.id && item.origin === searchMeta.origin);
          const comparing = compareIds.includes(result.id);

          return (
            <TripCard
              key={`${result.id}-${searchMeta.origin}`}
              result={result}
              isSaved={saved}
              isComparing={comparing}
              onToggleWatchlist={() => onToggleWatchlist(result)}
              onToggleCompare={() => toggleCompare(result.id)}
            />
          );
        })}
      </div>
    </section>
  );
}
