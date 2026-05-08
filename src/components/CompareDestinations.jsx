function currency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function CompareDestinations({ comparedResults }) {
  if (comparedResults.length < 2) {
    return (
      <section className="panel compare-panel">
        Select at least two destinations from the results cards to compare them side by side.
      </section>
    );
  }

  return (
    <section className="panel compare-panel">
      <div className="section-header compact">
        <div>
          <p className="eyebrow">Destination Comparison</p>
          <h2>Side-by-side pricing and season snapshot</h2>
        </div>
      </div>
      <div className="compare-grid">
        {comparedResults.map((result) => (
          <div key={result.id} className="compare-column">
            <h3>{result.destination}</h3>
            <p>{result.country}</p>
            <ul>
              <li>Total: {currency(result.estimatedTotalTripCost)}</li>
              <li>Dates: {result.bestTravelDates}</li>
              <li>Season: {result.seasonStatus}</li>
              <li>Why it works: {result.recommendationReason}</li>
              <li>Cheapest month: {result.priceCategories.cheapestMonth}</li>
              <li>Best weather month: {result.priceCategories.bestWeatherMonth}</li>
              <li>Recommendation: {result.recommendation}</li>
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
