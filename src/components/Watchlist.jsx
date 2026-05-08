function currency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function differenceLabel(value) {
  if (value === 0) {
    return "right at the normal range";
  }

  const amount = currency(Math.abs(value));
  return value < 0 ? `${amount} below the normal range` : `${amount} above the normal range`;
}

export default function Watchlist({ watchlist, onToggleWatchlist }) {
  if (!watchlist.length) {
    return (
      <section className="panel empty-state">
        <p className="eyebrow">Watchlist</p>
        <h2>No saved trips yet.</h2>
        <p className="subtle">
          Save destinations from the results page to track whether this month is a good time to book.
        </p>
      </section>
    );
  }

  return (
    <section className="watchlist-grid">
      {watchlist.map((item) => (
        <article key={`${item.id}-${item.origin}`} className="panel watchlist-card">
          <div className="card-top">
            <div>
              <p className="eyebrow">
                {item.origin} to {item.airportCode}
              </p>
              <h3>{item.destination}</h3>
            </div>
            <span className={`pill ${item.watchlistMetrics.priceSignal.toLowerCase()}`}>
              {item.watchlistMetrics.priceSignal}
            </span>
          </div>
          <p>
            <strong>Normal average trip cost:</strong> {currency(item.watchlistMetrics.normalAverageTripCost)}
          </p>
          <p>
            <strong>Current estimated cost:</strong> {currency(item.watchlistMetrics.currentEstimatedCost)}
          </p>
          <p>
            <strong>Current month tracked:</strong> {item.watchlistMetrics.currentMonth}
          </p>
          <p>
            <strong>Current signal:</strong> {differenceLabel(item.watchlistMetrics.priceDifferenceFromAverage)}
          </p>
          <p>
            <strong>Next best-value month:</strong> {item.watchlistMetrics.nextBestValueMonth}
          </p>
          <p>
            <strong>Savings vs normal month:</strong> {currency(item.watchlistMetrics.savingsVsAverage)}
          </p>
          <button type="button" className="secondary-button" onClick={() => onToggleWatchlist(item)}>
            Remove
          </button>
        </article>
      ))}
    </section>
  );
}
