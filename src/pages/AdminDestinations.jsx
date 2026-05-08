import { useEffect, useState } from "react";
import { createDestination, updateDestination } from "../services/api";

const blankForm = {
  name: "",
  airportCode: "",
  country: "",
  region: "",
  averageFlightCostFromLIT: 0,
  averageFlightCostFromAUS: 0,
  averageHotelNightlyCost: 0,
  averageRentalCarDailyCost: 0,
  peakSeasonMonths: "6,7,8",
  offSeasonMonths: "1,2",
  shoulderSeasonMonths: "3,4,5,9,10,11,12",
  bestWeatherMonths: "4,5,9",
  notes: "",
};

function monthStringToArray(value) {
  return value
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((item) => item >= 1 && item <= 12);
}

function destinationToForm(destination) {
  return {
    ...destination,
    peakSeasonMonths: destination.peakSeasonMonths.join(","),
    offSeasonMonths: destination.offSeasonMonths.join(","),
    shoulderSeasonMonths: destination.shoulderSeasonMonths.join(","),
    bestWeatherMonths: destination.bestWeatherMonths.join(","),
  };
}

export default function AdminDestinations({ destinations, onSaved }) {
  const [selectedId, setSelectedId] = useState("");
  const [form, setForm] = useState(blankForm);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!selectedId) {
      setForm(blankForm);
      return;
    }

    const destination = destinations.find((item) => item.id === selectedId);
    if (destination) {
      setForm(destinationToForm(destination));
    }
  }, [selectedId, destinations]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    const payload = {
      ...form,
      averageFlightCostFromLIT: Number(form.averageFlightCostFromLIT),
      averageFlightCostFromAUS: Number(form.averageFlightCostFromAUS),
      averageHotelNightlyCost: Number(form.averageHotelNightlyCost),
      averageRentalCarDailyCost: Number(form.averageRentalCarDailyCost),
      peakSeasonMonths: monthStringToArray(form.peakSeasonMonths),
      offSeasonMonths: monthStringToArray(form.offSeasonMonths),
      shoulderSeasonMonths: monthStringToArray(form.shoulderSeasonMonths),
      bestWeatherMonths: monthStringToArray(form.bestWeatherMonths),
    };

    if (selectedId) {
      await updateDestination(selectedId, payload);
      setMessage("Destination updated.");
    } else {
      await createDestination(payload);
      setMessage("Destination created.");
      setForm(blankForm);
    }

    await onSaved();
  }

  return (
    <section className="admin-layout">
      <div className="panel">
        <p className="eyebrow">Admin data</p>
        <h2>Editable sample destination catalog</h2>
        <p className="subtle">
          This page updates the local JSON file directly so you can refine pricing assumptions before real APIs are connected.
        </p>
        <label>
          Edit existing destination
          <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
            <option value="">Create new destination</option>
            {destinations.map((destination) => (
              <option key={destination.id} value={destination.id}>
                {destination.name} ({destination.airportCode})
              </option>
            ))}
          </select>
        </label>
      </div>

      <form className="panel admin-form" onSubmit={handleSubmit}>
        <div className="field-grid">
          <label>
            Destination name
            <input name="name" value={form.name} onChange={updateField} required />
          </label>
          <label>
            Airport code
            <input name="airportCode" value={form.airportCode} onChange={updateField} required />
          </label>
          <label>
            Country
            <input name="country" value={form.country} onChange={updateField} required />
          </label>
          <label>
            State/region
            <input name="region" value={form.region} onChange={updateField} required />
          </label>
          <label>
            Avg flight from LIT
            <input
              type="number"
              name="averageFlightCostFromLIT"
              value={form.averageFlightCostFromLIT}
              onChange={updateField}
              required
            />
          </label>
          <label>
            Avg flight from AUS
            <input
              type="number"
              name="averageFlightCostFromAUS"
              value={form.averageFlightCostFromAUS}
              onChange={updateField}
              required
            />
          </label>
          <label>
            Avg hotel nightly cost
            <input
              type="number"
              name="averageHotelNightlyCost"
              value={form.averageHotelNightlyCost}
              onChange={updateField}
              required
            />
          </label>
          <label>
            Avg rental car daily cost
            <input
              type="number"
              name="averageRentalCarDailyCost"
              value={form.averageRentalCarDailyCost}
              onChange={updateField}
              required
            />
          </label>
          <label>
            Peak season months
            <input
              name="peakSeasonMonths"
              value={form.peakSeasonMonths}
              onChange={updateField}
              placeholder="6,7,8"
            />
          </label>
          <label>
            Off-season months
            <input
              name="offSeasonMonths"
              value={form.offSeasonMonths}
              onChange={updateField}
              placeholder="1,2"
            />
          </label>
          <label>
            Shoulder season months
            <input
              name="shoulderSeasonMonths"
              value={form.shoulderSeasonMonths}
              onChange={updateField}
              placeholder="3,4,5,9,10,11"
            />
          </label>
          <label>
            Best weather months
            <input
              name="bestWeatherMonths"
              value={form.bestWeatherMonths}
              onChange={updateField}
              placeholder="4,5,9"
            />
          </label>
          <label className="field-wide">
            Notes
            <textarea name="notes" value={form.notes} onChange={updateField} rows="4" />
          </label>
        </div>

        <div className="form-footer">
          <button type="submit" className="primary-button">
            {selectedId ? "Save Destination" : "Add Destination"}
          </button>
          {message ? <span className="success-text">{message}</span> : null}
        </div>
      </form>
    </section>
  );
}

