function currency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatTag(tag) {
  return tag.charAt(0).toUpperCase() + tag.slice(1);
}

export default function TripCard({
  result,
  isSaved,
  isComparing,
  onToggleWatchlist,
  onToggleCompare,
}) {
  const recommendationClass = result.recommendation.toLowerCase().replace(/\s+/g, "-");

  return (
    <article className="trip-card">
      <div className="card-top">
        <div>
          <p className="eyebrow">
            {result.airportCode} • {result.country}
          </p>
          <h3>{result.destination}</h3>
        </div>
        <span className={`pill ${recommendationClass}`}>{result.recommendation}</span>
      </div>

      <div className="price-row total-row">
        <span>Estimated total</span>
        <strong>{currency(result.estimatedTotalTripCost)}</strong>
      </div>

      <div className="callout-box">
        <strong>Why it ranks well</strong>
        <p>{result.recommendationReason}</p>
      </div>

      <div className="price-grid">
        <div className="mini-stat">
          <span>Flight</span>
          <strong>{currency(result.estimatedFlightPrice)}</strong>
        </div>
        <div className="mini-stat">
          <span>Hotel</span>
          <strong>{currency(result.estimatedHotelPrice)}</strong>
        </div>
        <div className="mini-stat">
          <span>Rental car</span>
          <strong>{currency(result.estimatedRentalCarPrice)}</strong>
        </div>
      </div>

      {result.tags?.length ? (
        <div className="tag-row">
          {result.tags.map((tag) => (
            <span key={tag} className="detail-chip">
              {formatTag(tag)}
            </span>
          ))}
        </div>
      ) : null}

      <div className="info-list">
        <p>
          <strong>Best travel dates:</strong> {result.bestTravelDates}
        </p>
        <p>
          <strong>Season:</strong> {result.seasonStatus}
        </p>
        <p>
          <strong>Note:</strong> {result.weatherNote}
        </p>
      </div>

      <div className="categories">
        <p>
          <strong>Cheapest month:</strong> {result.priceCategories.cheapestMonth}
        </p>
        <p>
          <strong>Most expensive month:</strong> {result.priceCategories.mostExpensiveMonth}
        </p>
        <p>
          <strong>Best weather month:</strong> {result.priceCategories.bestWeatherMonth}
        </p>
        <p>
          <strong>Best overall value month:</strong> {result.priceCategories.bestOverallValueMonth}
        </p>
        <p>
          <strong>In-season:</strong> {result.priceCategories.inSeasonDates.join(", ")}
        </p>
        <p>
          <strong>Off-season:</strong> {result.priceCategories.offSeasonDates.join(", ")}
        </p>
        <p>
          <strong>Shoulder season:</strong> {result.priceCategories.shoulderSeasonDates.join(", ")}
        </p>
      </div>

      <div className="card-actions">
        <button type="button" className="secondary-button" onClick={onToggleCompare}>
          {isComparing ? "Remove From Compare" : "Compare"}
        </button>
        <button type="button" className="primary-button subtle-button" onClick={onToggleWatchlist}>
          {isSaved ? "Remove From Watchlist" : "Save To Watchlist"}
        </button>
      </div>
    </article>
  );
}
