import SearchForm from "../components/SearchForm";

export default function Dashboard({ destinations, onSearch, isSearching }) {
  const destinationExamples = destinations.slice(0, 6).map((item) => item.name);
  const quickPicks = destinations.slice(0, 5);

  return (
    <section className="dashboard-grid">
      <div className="panel hero-panel">
        <p className="eyebrow">Trip Timing Planner</p>
        <h2>Start with timing, value, and fit so the booking step is faster and smarter.</h2>
        <p className="subtle">
          Search one destination or compare several at once with destinations like{" "}
          <strong>{destinationExamples.join(", ")}</strong>.
        </p>
        <div className="quick-picks">
          {quickPicks.map((item) => (
            <span key={item.id} className="quick-pick">
              {item.name}
            </span>
          ))}
        </div>
        <div className="hero-metrics">
          <div>
            <strong>{destinations.length}</strong>
            <span>Destinations to compare</span>
          </div>
          <div>
            <strong>2</strong>
            <span>Origin airports today</span>
          </div>
          <div>
            <strong>Value</strong>
            <span>Budget, style, and timing filters</span>
          </div>
        </div>
      </div>

      <div className="panel">
        <SearchForm destinations={destinations} onSearch={onSearch} isSearching={isSearching} />
      </div>
    </section>
  );
}
