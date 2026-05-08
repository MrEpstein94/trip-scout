const headers = {
  "Content-Type": "application/json",
};

async function request(path, options = {}) {
  const response = await fetch(path, {
    headers,
    ...options,
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json();
}

export function fetchDestinations() {
  return request("/api/destinations");
}

export function searchTrips(payload) {
  return request("/api/trips/search", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createDestination(payload) {
  return request("/api/destinations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateDestination(id, payload) {
  return request(`/api/destinations/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function fetchIntegrationStatus() {
  return request("/api/integrations/status");
}

