const SystemSetting = require('../models/SystemSetting');

/**
 * SMART MATCHING ALGORITHM
 * 
 * Formula:
 * Total Score = (AvailabilityScore * W_avail + LocationScore * W_loc + QuantityScore * W_qty + CategoryScore * W_cat + TimingScore * W_time) / 100
 * 
 * Configurable weights default to:
 * - Availability: 30%
 * - Location: 25%
 * - Quantity Compatibility: 20%
 * - Food Category: 15%
 * - Request / Preparation Timing: 10%
 * 
 * NOTE: The matching score is a transparent coordination heuristic to help recipients
 * find timely, accessible food. It does not replace visual food inspection.
 */

// Haversine distance calculator in kilometers
const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const calculateSmartMatchScore = async (listing, recipient = null, weightsOverride = null) => {
  let weights = weightsOverride;
  if (!weights) {
    const setting = await SystemSetting.findOne({ key: 'global_config' }).lean();
    weights = setting?.matchingWeights || {
      availability: 30,
      location: 25,
      quantity: 20,
      category: 15,
      timing: 10,
    };
  }

  const now = new Date();
  const availableUntil = new Date(listing.availableUntil);
  const hoursRemaining = (availableUntil - now) / (1000 * 60 * 60);

  // 1. Availability Score (0 - weights.availability)
  let availRatio = 0;
  let availRating = 'Expired';
  let availDesc = 'Listing has expired';

  if (hoursRemaining > 6) {
    availRatio = 1.0;
    availRating = 'Excellent';
    availDesc = `Ample time remaining (${Math.round(hoursRemaining)} hours)`;
  } else if (hoursRemaining > 3) {
    availRatio = 0.85;
    availRating = 'Good';
    availDesc = `Good pickup window (${Math.round(hoursRemaining)} hours left)`;
  } else if (hoursRemaining > 1) {
    availRatio = 0.65;
    availRating = 'Urgent';
    availDesc = `Urgent pickup needed (~${Math.round(hoursRemaining)} hr remaining)`;
  } else if (hoursRemaining > 0) {
    availRatio = 0.35;
    availRating = 'Expiring Soon';
    availDesc = 'Less than 1 hour remaining';
  }
  const availabilityScore = Math.round(availRatio * weights.availability);

  // 2. Location Score (0 - weights.location)
  let locRatio = 0.8; // Default baseline if recipient location is not set
  let locRating = 'Standard Area';
  let locDesc = 'Metropolitan coordination zone';

  if (recipient?.address?.coordinates?.lat && listing.pickupLocation?.coordinates?.lat) {
    const dist = calculateDistanceKm(
      recipient.address.coordinates.lat,
      recipient.address.coordinates.lng,
      listing.pickupLocation.coordinates.lat,
      listing.pickupLocation.coordinates.lng
    );

    if (dist !== null) {
      if (dist < 3) {
        locRatio = 1.0;
        locRating = 'Very Close';
        locDesc = `Within ${dist.toFixed(1)} km`;
      } else if (dist < 10) {
        locRatio = 0.85;
        locRating = 'Nearby';
        locDesc = `Approx ${dist.toFixed(1)} km away`;
      } else if (dist < 25) {
        locRatio = 0.65;
        locRating = 'Moderate Distance';
        locDesc = `${dist.toFixed(1)} km (transport needed)`;
      } else {
        locRatio = 0.4;
        locRating = 'Distant';
        locDesc = `Over ${dist.toFixed(1)} km`;
      }
    }
  } else if (recipient?.address?.city && listing.pickupLocation?.city) {
    if (recipient.address.city.toLowerCase() === listing.pickupLocation.city.toLowerCase()) {
      locRatio = 0.95;
      locRating = 'Same City';
      locDesc = `In ${listing.pickupLocation.city}`;
    }
  }
  const locationScore = Math.round(locRatio * weights.location);

  // 3. Quantity Compatibility (0 - weights.quantity)
  const qty = listing.remainingQuantity || listing.quantity || 1;
  let qtyRatio = 0.8;
  let qtyRating = 'Suitable';
  let qtyDesc = `${qty} ${listing.unit} available`;

  if (qty >= 10 && qty <= 100) {
    qtyRatio = 1.0;
    qtyRating = 'Optimal Size';
    qtyDesc = `Ideal community batch (${qty} ${listing.unit})`;
  } else if (qty > 100) {
    qtyRatio = 0.85;
    qtyRating = 'Large Batch';
    qtyDesc = `Large volume (${qty} ${listing.unit}) - suited for shelters`;
  } else if (qty >= 3) {
    qtyRatio = 0.75;
    qtyRating = 'Manageable';
    qtyDesc = `Smaller parcel (${qty} ${listing.unit})`;
  } else {
    qtyRatio = 0.6;
    qtyRating = 'Limited';
    qtyDesc = `Single portions (${qty} ${listing.unit})`;
  }
  const quantityScore = Math.round(qtyRatio * weights.quantity);

  // 4. Food Category Score (0 - weights.category)
  let catRatio = 0.8;
  let catRating = 'Standard';
  let catDesc = listing.category;

  const preferredCategories = recipient?.preferences?.preferredCategories || [];
  if (preferredCategories.includes(listing.category)) {
    catRatio = 1.0;
    catRating = 'Preferred';
    catDesc = `Matches recipient preference for ${listing.category}`;
  } else if (['Cooked Meals', 'Groceries', 'Rice', 'Vegetables'].includes(listing.category)) {
    catRatio = 0.9;
    catRating = 'High Need';
    catDesc = `Staple nutrition: ${listing.category}`;
  } else {
    catRatio = 0.75;
    catRating = 'Available';
    catDesc = listing.category;
  }
  const categoryScore = Math.round(catRatio * weights.category);

  // 5. Timing & Freshness Score (0 - weights.timing)
  const listingAgeHours = (now - new Date(listing.createdAt || now)) / (1000 * 60 * 60);
  let timeRatio = 0.8;
  let timeRating = 'Standard';
  let timeDesc = 'Listed recently';

  if (listingAgeHours < 2) {
    timeRatio = 1.0;
    timeRating = 'Fresh Listing';
    timeDesc = 'Published in the last 2 hours';
  } else if (listingAgeHours < 6) {
    timeRatio = 0.85;
    timeRating = 'Recent';
    timeDesc = 'Published within 6 hours';
  } else if (listingAgeHours < 24) {
    timeRatio = 0.7;
    timeRating = 'Same Day';
    timeDesc = 'Published today';
  } else {
    timeRatio = 0.5;
    timeRating = 'Active';
    timeDesc = 'Multi-day listing';
  }
  const timingScore = Math.round(timeRatio * weights.timing);

  const totalScore = Math.min(
    100,
    Math.max(0, availabilityScore + locationScore + quantityScore + categoryScore + timingScore)
  );

  let overallRating = 'Moderate';
  if (totalScore >= 85) overallRating = 'Excellent';
  else if (totalScore >= 70) overallRating = 'Very Good';
  else if (totalScore >= 50) overallRating = 'Good';

  return {
    score: totalScore,
    matchLabel: `${totalScore}% Match`,
    rating: overallRating,
    breakdown: {
      availability: { score: availabilityScore, max: weights.availability, rating: availRating, description: availDesc },
      location: { score: locationScore, max: weights.location, rating: locRating, description: locDesc },
      quantity: { score: quantityScore, max: weights.quantity, rating: qtyRating, description: qtyDesc },
      category: { score: categoryScore, max: weights.category, rating: catRating, description: catDesc },
      timing: { score: timingScore, max: weights.timing, rating: timeRating, description: timeDesc },
    },
    disclaimer: 'Smart Match Score is a transparent coordination guide based on availability, proximity, quantity, and category.',
  };
};

module.exports = { calculateSmartMatchScore };
