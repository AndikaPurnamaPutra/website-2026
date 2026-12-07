// The visitor's city for the Story clocks card (src/js/statement-clocks.js;
// user, 7 Dec 2026). Vercel works it out from the IP address and passes it
// in request headers; nothing is stored. Not there (local dev, or Vercel has
// no city for the address): null, and the card keeps the time zone's city.
const header = (request, name) => {
  const value = request.headers.get(name);
  if (!value) return null;
  try {
    return decodeURIComponent(value); // Vercel sends the city URL-encoded
  } catch {
    return value;
  }
};

export function GET(request) {
  return Response.json(
    {
      city: header(request, "x-vercel-ip-city"),
      timeZone: header(request, "x-vercel-ip-timezone"),
    },
    // Per visitor: never kept by a shared cache.
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
