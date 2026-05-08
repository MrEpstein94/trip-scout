import { useState } from "react";

const initialState = {
  origin: "AUS",
  query: "",
  tripLength: "5-days",
  customDays: 5,
  travelerCount: 2,
  maxBudget: "",
  destinationStyle: "any",
  sortBy: "value",
};

export default function SearchForm({ destinations, onSearch, isSearching }) {
  const [form, setForm] = useState(initialState);
  const suggestions = destinations.slice(0, 6).map((item) => item.name);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function applySuggestion(value) {
    setForm((current) => ({ ...current, query: value }));
  }

  function submit(event) {
    event.preventDefault();
    onSearch({
      ...form,
      travelerCount: Number(form.travelerCount),
      customDays: Number(form.customDays),
      maxBudget: form.maxBudget ? Number(form.maxBudget) : null,
    });
  }

  return (
    <form className="search-form" onSubmit={submit}>
      <div>
        <p className="eyebrow">Search setup</p>
        <h2 className="form-title">Build a short list that matches budget and trip style.</h2>
      </div>

      <div className="field-grid">
        <label>
          Starting airport
          <select name="origin" value={form.origin} onChange={updateField}>
            <option value="AUS">Austin, Texas (AUS)</option>
            <option value="LIT">Little Rock, Arkansas (LIT)</option>
          </select>
        </label>

        <label className="field-wide">
          Destination city, country, region, or airport
          <input
            name="query"
            value={form.query}
            onChange={updateField}
            placeholder="Paris, Denver, Tokyo, Mexico, or CDG"
          />
        </label>

        <label>
          Destination style
          <select name="destinationStyle" value={form.destinationStyle} onChange={updateField}>
            <option value="any">Any style</option>
            <option value="beach">Beach</option>
            <option value="city">City</option>
            <option value="outdoors">Outdoors</option>
            <option value="family">Family-friendly</option>
            <option value="international">International</option>
          </select>
        </label>

        <label>
          Sort results by
          <select name="sortBy" value={form.sortBy} onChange={updateField}>
            <option value="value">Best value</option>
            <option value="price">Lowest estimated price</option>
            <option value="weather">Best weather alignment</option>
          </select>
        </label>

        <label>
          Trip length
          <select name="tripLength" value={form.tripLength} onChange={updateField}>
            <option value="weekend">Weekend</option>
            <option value="3-days">3 days</option>
            <option value="5-days">5 days</option>
            <option value="7-days">7 days</option>
            <option value="custom">Custom</option>
          </select>
        </label>

        <label>
          Traveler count
          <input
            type="number"
            min="1"
            max="10"
            name="travelerCount"
            value={form.travelerCount}
            onChange={updateField}
          />
        </label>

        <label>
          Max total budget
          <input
            type="number"
            min="0"
            step="50"
            name="maxBudget"
            value={form.maxBudget}
            onChange={updateField}
            placeholder="Optional"
          />
        </label>

        {form.tripLength === "custom" ? (
          <label>
            Custom days
            <input
              type="number"
              min="2"
              max="21"
              name="customDays"
              value={form.customDays}
              onChange={updateField}
            />
          </label>
        ) : null}
      </div>

      <div className="suggestion-row" aria-label="Popular searches">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            className="suggestion-chip"
            onClick={() => applySuggestion(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>

      <button type="submit" className="primary-button" disabled={isSearching}>
        {isSearching ? "Building shortlist..." : "Find Best Trip Options"}
      </button>
    </form>
  );
}
