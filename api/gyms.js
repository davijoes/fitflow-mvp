// Vercel Serverless Function — POST /api/gyms
// Finds ALL nearby gyms (big and small) using Google Places API

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { lat, lng, city } = req.body;
  const apiKey = process.env.GOOGLE_PLACES_KEY;

  if (!apiKey) {
    return res.status(200).json({ gyms: getFallbackGyms(city || 'Nairobi'), source: 'fallback' });
  }

  try {
    // Search with 5km radius and get up to 60 results across 3 pages
    const allGyms = [];
    let nextPageToken = null;
    let pages = 0;

    do {
      const baseUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=5000&type=gym&key=${apiKey}`;
      const url = nextPageToken
        ? `${baseUrl}&pagetoken=${nextPageToken}`
        : baseUrl;

      const response = await fetch(url);
      const data = await response.json();

      if (data.results) {
        const mapped = data.results.map(place => ({
          id: place.place_id,
          name: place.name,
          address: place.vicinity,
          rating: place.rating,
          totalRatings: place.user_ratings_total,
          lat: place.geometry.location.lat,
          lng: place.geometry.location.lng,
          open: place.opening_hours?.open_now,
          priceLevel: place.price_level,
          estimatedMonthlyKsh: estimatePrice(place.price_level, place.name),
          distance: lat && lng ? calcDistance(lat, lng, place.geometry.location.lat, place.geometry.location.lng) : null,
        }));
        allGyms.push(...mapped);
      }

      nextPageToken = data.next_page_token || null;
      pages++;

      // Google requires a short delay before using next_page_token
      if (nextPageToken && pages < 3) await delay(2000);

    } while (nextPageToken && pages < 3);

    // Sort by distance if available, else by rating
    allGyms.sort((a, b) => {
      if (a.distanceM !== undefined && b.distanceM !== undefined) return a.distanceM - b.distanceM;
      return (b.rating || 0) - (a.rating || 0);
    });

    return res.status(200).json({ gyms: allGyms, source: 'google', total: allGyms.length });
  } catch (err) {
    return res.status(200).json({ gyms: getFallbackGyms(city || 'Nairobi'), source: 'fallback' });
  }
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function calcDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // metres
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLng/2)**2;
  const d = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return d < 1000 ? `${Math.round(d)} m` : `${(d/1000).toFixed(1)} km`;
}

function estimatePrice(level, name) {
  const n = (name || '').toLowerCase();
  if (n.includes('virgin') || n.includes('imax')) return 'KSh 8,000–12,000/mo';
  if (n.includes('gym life') || n.includes('gold') || n.includes('power')) return 'KSh 3,000–6,000/mo';
  if (n.includes('planet')) return 'KSh 4,000–7,000/mo';
  if (level === 4) return 'KSh 8,000–12,000/mo';
  if (level === 3) return 'KSh 6,000–10,000/mo';
  if (level === 2) return 'KSh 3,000–6,000/mo';
  if (level === 1) return 'KSh 1,500–3,000/mo';
  // No price level = small/community gym
  return 'KSh 1,000–3,000/mo';
}

function getFallbackGyms(city) {
  // Expanded list including small/local gyms for Nairobi
  return [
    { id: '1', name: 'Gym Life Nairobi', address: 'Westlands, Nairobi', rating: 4.5, totalRatings: 312, estimatedMonthlyKsh: 'KSh 6,000–8,000/mo', open: true, distance: '1.2 km' },
    { id: '2', name: 'Planet Fitness Kenya', address: 'CBD, Nairobi', rating: 4.3, totalRatings: 204, estimatedMonthlyKsh: 'KSh 4,000–6,000/mo', open: true, distance: '2.1 km' },
    { id: '3', name: 'IMAX Gym', address: 'Kilimani, Nairobi', rating: 4.6, totalRatings: 189, estimatedMonthlyKsh: 'KSh 7,000–10,000/mo', open: true, distance: '1.8 km' },
    { id: '4', name: 'Flex Fitness Center', address: 'Ngong Road, Nairobi', rating: 4.1, totalRatings: 87, estimatedMonthlyKsh: 'KSh 2,500–4,000/mo', open: true, distance: '3.2 km' },
    { id: '5', name: 'Iron Paradise Gym', address: 'South B, Nairobi', rating: 4.4, totalRatings: 143, estimatedMonthlyKsh: 'KSh 2,000–3,500/mo', open: false, distance: '2.7 km' },
    { id: '6', name: 'Virgin Active Kenya', address: 'Westgate Mall, Westlands', rating: 4.7, totalRatings: 521, estimatedMonthlyKsh: 'KSh 8,000–12,000/mo', open: true, distance: '4.1 km' },
    { id: '7', name: 'Eastleigh Community Gym', address: 'Eastleigh, Nairobi', rating: 3.9, totalRatings: 34, estimatedMonthlyKsh: 'KSh 1,000–2,000/mo', open: true, distance: '3.8 km' },
    { id: '8', name: 'Buruburu Fitness Hub', address: 'Buruburu, Nairobi', rating: 4.0, totalRatings: 56, estimatedMonthlyKsh: 'KSh 1,500–2,500/mo', open: true, distance: '5.2 km' },
    { id: '9', name: 'Karen Club Gym', address: 'Karen, Nairobi', rating: 4.2, totalRatings: 78, estimatedMonthlyKsh: 'KSh 3,000–5,000/mo', open: true, distance: '6.1 km' },
    { id: '10', name: 'Pumwani Sports Gym', address: 'Pumwani, Nairobi', rating: 3.8, totalRatings: 22, estimatedMonthlyKsh: 'KSh 800–1,500/mo', open: true, distance: '4.4 km' },
    { id: '11', name: 'Ruiru Fitness Center', address: 'Ruiru Town', rating: 4.1, totalRatings: 45, estimatedMonthlyKsh: 'KSh 1,200–2,000/mo', open: true, distance: '7.3 km' },
    { id: '12', name: 'Kahawa Gym & Fitness', address: 'Kahawa West', rating: 3.7, totalRatings: 18, estimatedMonthlyKsh: 'KSh 1,000–1,800/mo', open: true, distance: '8.1 km' },
  ];
}
