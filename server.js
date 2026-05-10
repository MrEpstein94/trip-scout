const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3011;
const DESTINATIONS_FILE = path.join(__dirname, "destinations.json");
const DIST_DIR = path.join(__dirname, "dist");
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

app.use(cors());
app.use(express.json());

function hasSupabaseRestConfig() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function buildSupabaseRestConfig() {
  const baseUrl = String(process.env.SUPABASE_URL || "").trim().replace(/\/$/, "");
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!baseUrl || !serviceRoleKey) {
    return null;
  }
  return {
    restUrl: `${baseUrl}/rest/v1`,
    serviceRoleKey,
  };
}

const supabaseRest = buildSupabaseRestConfig();
const DESTINATIONS_STATE_KEY = "trip_scout_destinations";

async function restRequest(pathname, options = {}) {
  if (!supabaseRest) {
    throw new Error("Supabase REST config is not available.");
  }

  const response = await fetch(`${supabaseRest.restUrl}${pathname}`, {
    method: options.method || "GET",
    headers: {
      apikey: supabaseRest.serviceRoleKey,
      Authorization: `Bearer ${supabaseRest.serviceRoleKey}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Supabase REST request failed (${response.status}): ${body || response.statusText}`);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function readDestinations() {
  return JSON.parse(fs.readFileSync(DESTINATIONS_FILE, "utf-8"));
}

function writeDestinations(destinations) {
  fs.writeFileSync(DESTINATIONS_FILE, JSON.stringify(destinations, null, 2));
}

async function loadDestinations() {
  if (!hasSupabaseRestConfig()) {
    return readDestinations();
  }

  const rows = await restRequest(
    `/app_state?select=key,value&key=eq.${encodeURIComponent(DESTINATIONS_STATE_KEY)}`
  );
  if (rows.length > 0 && Array.isArray(rows[0].value)) {
    return rows[0].value;
  }

  const seeded = readDestinations();
  await saveDestinations(seeded);
  return seeded;
}

async function saveDestinations(destinations) {
  if (!hasSupabaseRestConfig()) {
    writeDestinations(destinations);
    return destinations;
  }

  await restRequest("/app_state?on_conflict=key", {
    method: "POST",
    headers: {
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: [
      {
        key: DESTINATIONS_STATE_KEY,
        value: destinations,
      },
    ],
  });
  return destinations;
}

function getTripLengthDays(tripLength, customDays) {
  const presets = {
    weekend: 2,
    "3-days": 3,
    "5-days": 5,
    "7-days": 7,
  };

  if (tripLength === "custom") {
    return Math.max(2, Number(customDays) || 2);
  }

  return presets[tripLength] || 3;
}

function getSeasonForMonth(destination, month) {
  if (destination.peakSeasonMonths.includes(month)) {
    return "peak season";
  }
  if (destination.offSeasonMonths.includes(month)) {
    return "off-season";
  }
  return "shoulder season";
}

function seasonMultiplier(season) {
  if (season === "peak season") {
    return 1.22;
  }
  if (season === "off-season") {
    return 0.82;
  }
  return 1;
}

function hotelMultiplier(season) {
  if (season === "peak season") {
    return 1.18;
  }
  if (season === "off-season") {
    return 0.8;
  }
  return 0.96;
}

function carMultiplier(season) {
  if (season === "peak season") {
    return 1.12;
  }
  if (season === "off-season") {
    return 0.9;
  }
  return 0.98;
}

function getWeatherNote(destination, month, season) {
  const badWeatherSignals = /(storm|humid|hot|brutally|rainy|wet)/i.test(destination.notes);
  const hasBestWeather = destination.bestWeatherMonths.includes(month);

  if (hasBestWeather) {
    return `Best weather window in ${MONTH_NAMES[month - 1]}. ${destination.notes}`;
  }
  if (season === "off-season" && badWeatherSignals) {
    return `Lower prices, but conditions can be less predictable in ${MONTH_NAMES[month - 1]}. ${destination.notes}`;
  }
  if (season === "peak season") {
    return `Expect stronger demand and less pricing flexibility in ${MONTH_NAMES[month - 1]}. ${destination.notes}`;
  }

  return `Balanced season with moderate demand in ${MONTH_NAMES[month - 1]}. ${destination.notes}`;
}

function getMonthlyEstimate(destination, origin, travelers, days, month) {
  const season = getSeasonForMonth(destination, month);
  const flightBase =
    origin === "LIT"
      ? destination.averageFlightCostFromLIT
      : destination.averageFlightCostFromAUS;
  const nights = Math.max(days - 1, 1);
  const flightPrice = Math.round(flightBase * seasonMultiplier(season));
  const hotelPrice = Math.round(
    destination.averageHotelNightlyCost * hotelMultiplier(season) * nights
  );
  const rentalCarPrice = Math.round(
    destination.averageRentalCarDailyCost * carMultiplier(season) * days
  );
  const totalTripCost =
    flightPrice * travelers + hotelPrice + rentalCarPrice;
  const bestWeather = destination.bestWeatherMonths.includes(month);
  const weatherNote = getWeatherNote(destination, month, season);

  return {
    month,
    monthName: MONTH_NAMES[month - 1],
    season,
    flightPrice,
    hotelPrice,
    rentalCarPrice,
    totalTripCost,
    bestWeather,
    weatherNote,
  };
}

function rankRecommendation(estimate, cheapestTotal, bestWeatherTotal) {
  const expensiveThreshold = cheapestTotal * 1.32;
  const hasBadWeatherSignal = /(storm|brutally|humid|rainy|wet|hot)/i.test(
    estimate.weatherNote
  );

  if (
    estimate.season === "peak season" &&
    (estimate.totalTripCost >= expensiveThreshold || hasBadWeatherSignal)
  ) {
    return "Avoid";
  }
  if (estimate.totalTripCost === cheapestTotal) {
    return "Cheapest";
  }
  if (estimate.bestWeather && estimate.totalTripCost === bestWeatherTotal) {
    return "Best weather";
  }
  return "Best value";
}

function monthListToLabels(months) {
  return months.map((month) => MONTH_NAMES[month - 1]);
}

function getBestDateRange(monthName, days) {
  const endDay = Math.min(6 + days, 26);
  return `${monthName} 6-${endDay}`;
}

function getDestinationTags(destination) {
  const haystack = `${destination.name} ${destination.country} ${destination.region} ${destination.notes}`.toLowerCase();
  const tags = [];

  if (/(beach|tropical|coast|hurricane|sunny)/.test(haystack)) {
    tags.push("beach");
  }
  if (
    /(city|museum|urban|hotel|event|crowds|park)/.test(haystack) ||
    ["New York City", "London", "Paris", "Tokyo", "Rome", "Las Vegas"].includes(destination.name)
  ) {
    tags.push("city");
  }
  if (
    /(outdoor|ski|mountain|spring|weather|hiking)/.test(haystack) ||
    ["Denver", "San Diego"].includes(destination.name)
  ) {
    tags.push("outdoors");
  }
  if (["Orlando", "Cancun", "San Diego"].includes(destination.name)) {
    tags.push("family");
  }
  if (!["United States", "Mexico"].includes(destination.country)) {
    tags.push("international");
  }

  return tags;
}

function buildRecommendationReason(bestValueEstimate, cheapestEstimate) {
  const premiumVsCheapest = bestValueEstimate.totalTripCost - cheapestEstimate.totalTripCost;
  const premiumLabel =
    premiumVsCheapest <= 0 ? "at the lowest modeled cost" : `for only $${premiumVsCheapest} more than the cheapest month`;

  if (bestValueEstimate.bestWeather) {
    return `${bestValueEstimate.monthName} stands out for weather and value, ${premiumLabel}.`;
  }
  if (bestValueEstimate.season === "shoulder season") {
    return `${bestValueEstimate.monthName} lands in shoulder season, which keeps crowds and pricing more balanced ${premiumLabel}.`;
  }

  return `${bestValueEstimate.monthName} is the best overall tradeoff ${premiumLabel}.`;
}

function buildTripOption(destination, origin, travelers, tripLength, customDays) {
  const days = getTripLengthDays(tripLength, customDays);
  const monthlyEstimates = Array.from({ length: 12 }, (_, index) =>
    getMonthlyEstimate(destination, origin, travelers, days, index + 1)
  );
  const cheapestEstimate = monthlyEstimates.reduce((best, current) =>
    current.totalTripCost < best.totalTripCost ? current : best
  );
  const mostExpensiveEstimate = monthlyEstimates.reduce((worst, current) =>
    current.totalTripCost > worst.totalTripCost ? current : worst
  );
  const bestWeatherCandidates = monthlyEstimates.filter((estimate) => estimate.bestWeather);
  const bestWeatherEstimate =
    bestWeatherCandidates.reduce(
      (best, current) =>
        current.totalTripCost < best.totalTripCost ? current : best,
      bestWeatherCandidates[0] || cheapestEstimate
    ) || cheapestEstimate;
  const bestValueEstimate = monthlyEstimates.reduce((best, current) => {
    const bestScore =
      best.totalTripCost - (best.bestWeather ? 120 : 0) - (best.season === "shoulder season" ? 80 : 0);
    const currentScore =
      current.totalTripCost -
      (current.bestWeather ? 120 : 0) -
      (current.season === "shoulder season" ? 80 : 0);
    return currentScore < bestScore ? current : best;
  });
  const currentMonth = new Date().getMonth() + 1;
  const currentEstimate = monthlyEstimates.find((item) => item.month === currentMonth) || cheapestEstimate;
  const averageTripCost = Math.round(
    monthlyEstimates.reduce((sum, estimate) => sum + estimate.totalTripCost, 0) /
      monthlyEstimates.length
  );

  return {
    id: destination.id,
    destination: destination.name,
    airportCode: destination.airportCode,
    country: destination.country,
    region: destination.region,
    tags: getDestinationTags(destination),
    bestTravelDates: getBestDateRange(bestValueEstimate.monthName, days),
    estimatedFlightPrice: bestValueEstimate.flightPrice,
    estimatedHotelPrice: bestValueEstimate.hotelPrice,
    estimatedRentalCarPrice: bestValueEstimate.rentalCarPrice,
    estimatedTotalTripCost: bestValueEstimate.totalTripCost,
    seasonStatus: bestValueEstimate.season,
    weatherNote: bestValueEstimate.weatherNote,
    recommendation: "Best value",
    recommendationReason: buildRecommendationReason(bestValueEstimate, cheapestEstimate),
    travelerCount: travelers,
    tripDays: days,
    priceCategories: {
      cheapestMonth: cheapestEstimate.monthName,
      mostExpensiveMonth: mostExpensiveEstimate.monthName,
      bestWeatherMonth: bestWeatherEstimate.monthName,
      bestOverallValueMonth: bestValueEstimate.monthName,
      inSeasonDates: monthListToLabels(destination.peakSeasonMonths),
      offSeasonDates: monthListToLabels(destination.offSeasonMonths),
      shoulderSeasonDates: monthListToLabels(destination.shoulderSeasonMonths),
    },
    watchlistMetrics: {
      normalAverageTripCost: averageTripCost,
      currentEstimatedCost: currentEstimate.totalTripCost,
      currentMonth: currentEstimate.monthName,
      nextBestValueMonth: bestValueEstimate.monthName,
      savingsVsAverage: Math.max(0, averageTripCost - currentEstimate.totalTripCost),
      priceDifferenceFromAverage: currentEstimate.totalTripCost - averageTripCost,
      priceSignal:
        currentEstimate.totalTripCost <= cheapestEstimate.totalTripCost * 1.08
          ? "Good"
          : currentEstimate.totalTripCost >= cheapestEstimate.totalTripCost * 1.22
            ? "Expensive"
            : "Fair",
    },
    scoring: {
      bestValueScore:
        bestValueEstimate.totalTripCost -
        (bestValueEstimate.bestWeather ? 120 : 0) -
        (bestValueEstimate.season === "shoulder season" ? 80 : 0),
      avoidCandidate: rankRecommendation(
        bestValueEstimate,
        cheapestEstimate.totalTripCost,
        bestWeatherEstimate.totalTripCost
      ) === "Avoid",
      bestWeatherMonth: bestWeatherEstimate.monthName,
    },
  };
}

function filterDestinations(destinations, query) {
  if (!query || !query.trim()) {
    return destinations;
  }

  const tokens = query
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return destinations.filter((destination) =>
    tokens.some((token) =>
      [destination.name, destination.country, destination.region, destination.airportCode]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(token))
    )
  );
}

function matchesStyleFilter(destination, style) {
  if (!style || style === "any") {
    return true;
  }

  return getDestinationTags(destination).includes(style);
}

function applyBudgetFilter(results, maxBudget) {
  const budget = Number(maxBudget);

  if (!budget) {
    return results;
  }

  return results.filter((result) => result.estimatedTotalTripCost <= budget);
}

function sortResults(results, sortBy) {
  const sorted = [...results];

  if (sortBy === "price") {
    return sorted.sort((a, b) => a.estimatedTotalTripCost - b.estimatedTotalTripCost);
  }
  if (sortBy === "weather") {
    return sorted.sort((a, b) => {
      const scoreA = a.priceCategories.bestOverallValueMonth === a.priceCategories.bestWeatherMonth ? 1 : 0;
      const scoreB = b.priceCategories.bestOverallValueMonth === b.priceCategories.bestWeatherMonth ? 1 : 0;
      return scoreB - scoreA || a.estimatedTotalTripCost - b.estimatedTotalTripCost;
    });
  }

  return sorted.sort((a, b) => a.scoring.bestValueScore - b.scoring.bestValueScore);
}

async function fetchLiveTravelEstimates() {
  return {
    status: "not_configured",
    message:
      "Using the local planning model now. Live flight and hotel providers can be connected later.",
  };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "Trip Scout" });
});

app.get("/api/destinations", async (_req, res) => {
  try {
    res.json(await loadDestinations());
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post("/api/trips/search", async (req, res) => {
  const {
    origin,
    query,
    tripLength,
    customDays,
    travelerCount,
    maxBudget,
    sortBy,
    destinationStyle,
  } = req.body;
  try {
    const destinations = filterDestinations(await loadDestinations(), query).filter((destination) =>
      matchesStyleFilter(destination, destinationStyle)
    );
    const travelers = Math.max(1, Number(travelerCount) || 1);

    const results = destinations
      .map((destination) =>
        buildTripOption(destination, origin || "AUS", travelers, tripLength, customDays)
      );
    const filteredResults = applyBudgetFilter(results, maxBudget);
    const rankedResults = sortResults(filteredResults, sortBy);

    const bestWeatherIndex = rankedResults.findIndex(
      (item) => item.priceCategories.bestOverallValueMonth === item.scoring.bestWeatherMonth
    );

    const annotatedResults = rankedResults.map((result, index) => {
      let recommendation = "Best value";

      if (result.scoring.avoidCandidate) {
        recommendation = "Avoid";
      } else if (index === 0) {
        recommendation = "Cheapest";
      } else if (bestWeatherIndex === index) {
        recommendation = "Best weather";
      }

      return {
        ...result,
        recommendation,
      };
    });

    res.json({
      origin: origin || "AUS",
      travelerCount: travelers,
      tripLength,
      customDays,
      maxBudget: Number(maxBudget) || null,
      sortBy: sortBy || "value",
      destinationStyle: destinationStyle || "any",
      results: annotatedResults.map(({ scoring, ...result }) => result),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post("/api/destinations", async (req, res) => {
  try {
    const destinations = await loadDestinations();
    const payload = req.body;
    const nextDestination = {
      ...payload,
      id:
        payload.id ||
        `${payload.name}-${payload.country}`
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
    };

    destinations.push(nextDestination);
    await saveDestinations(destinations);
    res.status(201).json(nextDestination);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put("/api/destinations/:id", async (req, res) => {
  try {
    const destinations = await loadDestinations();
    const index = destinations.findIndex((destination) => destination.id === req.params.id);

    if (index === -1) {
      res.status(404).json({ message: "Destination not found" });
      return;
    }

    destinations[index] = {
      ...destinations[index],
      ...req.body,
      id: destinations[index].id,
    };

    await saveDestinations(destinations);
    res.json(destinations[index]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/api/integrations/status", async (_req, res) => {
  const providerStatus = await fetchLiveTravelEstimates();
  res.json(providerStatus);
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));

  app.use((req, res, next) => {
    if (req.path.startsWith("/api/")) {
      next();
      return;
    }

    res.sendFile(path.join(DIST_DIR, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`Trip Scout server listening on http://localhost:${PORT}`);
});
