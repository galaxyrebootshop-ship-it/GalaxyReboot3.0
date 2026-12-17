// functions/_lib/shipping.js
// Single source of truth for Shiprocket zone rates, parcel volumetric dimensions,
// packaging + rate safety buffers (₹30 / ₹45 / ₹60), COD/Postpaid handling fees,
// and Shiprocket Quick hyperlocal Same-Day eligibility (max ~45 km from PIN 741249).

export const PARCEL_TIERS = {
  S: {
    code: 'S',
    label: 'Compact Box (≤ 500g)',
    unitWeightKg: 0.5,
    lengthCm: 18,
    breadthCm: 12,
    heightCm: 5,
    packagingFee: 30,
    wbBaseCourier: 69,
    indiaBaseCourier: 109,
    wbExtraHalfKg: 35,
    indiaExtraHalfKg: 55,
    sameDayAllowed: true,
    sameDayCourierByZone: { 1: 119, 2: 199, 3: 299 }
  },
  M: {
    code: 'M',
    label: 'Medium Box (1.5 kg)',
    unitWeightKg: 1.5,
    lengthCm: 28,
    breadthCm: 22,
    heightCm: 12,
    packagingFee: 45,
    wbBaseCourier: 114,
    indiaBaseCourier: 184,
    wbExtraHalfKg: 35,
    indiaExtraHalfKg: 55,
    sameDayAllowed: true,
    sameDayCourierByZone: { 1: 144, 2: 224, 3: 324 }
  },
  L: {
    code: 'L',
    label: 'Large Laptop/Appliance Box (3.5 kg)',
    unitWeightKg: 3.5,
    lengthCm: 42,
    breadthCm: 32,
    heightCm: 12,
    packagingFee: 60,
    wbBaseCourier: 199,
    indiaBaseCourier: 299,
    wbExtraHalfKg: 35,
    indiaExtraHalfKg: 55,
    sameDayAllowed: true,
    sameDayCourierByZone: { 1: 189, 2: 269, 3: 369 }
  },
  XL: {
    code: 'XL',
    label: 'Heavy Crate / Bulky Item (10 kg)',
    unitWeightKg: 10.0,
    lengthCm: 58,
    breadthCm: 46,
    heightCm: 18,
    packagingFee: 60,
    wbBaseCourier: 419,
    indiaBaseCourier: 639,
    wbExtraHalfKg: 35,
    indiaExtraHalfKg: 55,
    sameDayAllowed: false,
    sameDayCourierByZone: {}
  }
};

export const CATEGORY_TO_TIER = {
  'Mobiles & Smartphones': 'S',
  'SSDs & Storage': 'S',
  'RAM & Memory': 'S',
  'Audio, Headphones & Speakers': 'S',
  'Smartwatches & Wearables': 'S',
  'Keyboards, Mice & Webcams': 'S',
  'Cables, Adapters & Accessories': 'S',

  'Tablets & iPads': 'M',
  'Processors, Motherboards & GPUs': 'M',
  'Chargers, Batteries & Power Banks': 'M',
  'Cameras, CCTV & Security': 'M',
  'Routers, Wi-Fi & Networking': 'M',
  'Gaming Consoles & Accessories': 'M',

  'Laptops & Notebooks': 'L',
  'Printers, Scanners & Ink': 'L',
  'Kitchen & Home Appliances': 'L',
  'Inverters, UPS & Stabilizers': 'L',

  'Desktop PCs & Monitors': 'XL',
  'Televisions (Smart & LED TVs)': 'XL',
  'Refrigerators & Freezers': 'XL',
  'Washing Machines & Dryers': 'XL',
  'Air Conditioners & Coolers': 'XL'
};

// Shiprocket Quick hyperlocal radius coverage (~45 km max from Pickup Hub 741249 Haringhata, Nadia)
const SAME_DAY_ZONE_1_PINS = new Set([
  '741249', '741221', '741246', '741252', '741257', // Haringhata / Jaguli / Mohanpur
  '741234', '741235', '741250', '741251',           // Kalyani / Gayeshpur
  '741222', '741223', '741224', '741245', '741253', // Chakdaha nearby
  '743145', '743134', '743135', '743136'            // Kanchrapara / Halisahar
]);

const SAME_DAY_ZONE_2_PINS = new Set([
  '741201', '741202', '741204', '741232', '741233', '741238', '741247', '741248', '741255', '741256', // Ranaghat belt
  '743263', '743222', '743221', '743262', '743248', // Habra / Ashoknagar / Gobardanga
  '743165', '743166', '743123', '743126', '743127', '743128', // Naihati / Bhatpara / Barrackpore belt
  '700120', '700121', '700122', '700123', '700124', '700125', '700126', '700127', '700128', '700129', '700130', '700131' // Barrackpore / Madhyamgram / Barasat
]);

const SAME_DAY_ZONE_3_PINS = new Set([
  '743235', '741101', '741102', '741103', // Bongaon / Krishnanagar outer edge (~40-45 km)
  '700028', '700030', '700051', '700052', '700055', '700059', '700065', '700074', '700079', '700080', '700081', '700091', // Airport / Dum Dum / Salt Lake / Rajarhat
  '700101', '700102', '700110', '700111', '700112', '700113', '700114', '700115', '700116', '700117', '700118', '700119', '700132', '700135', '700136', '700156', '700157' // North Kolkata / New Town
]);

export function getSameDayZoneInfo(pincode) {
  const pin = String(pincode || '').trim();
  if (!/^\d{6}$/.test(pin)) {
    return { eligible: false, zone: 0, distanceLabel: 'Enter 6-digit PIN', areaHint: '' };
  }
  if (SAME_DAY_ZONE_1_PINS.has(pin)) {
    return { eligible: true, zone: 1, distanceLabel: '0–15 km', areaHint: 'Haringhata / Kalyani / Chakdaha' };
  }
  if (SAME_DAY_ZONE_2_PINS.has(pin)) {
    return { eligible: true, zone: 2, distanceLabel: '15–32 km', areaHint: 'Habra / Ranaghat / Barrackpore / Barasat' };
  }
  if (SAME_DAY_ZONE_3_PINS.has(pin)) {
    return { eligible: true, zone: 3, distanceLabel: '32–45 km', areaHint: 'North Kolkata / Dum Dum / Bongaon / Krishnanagar' };
  }
  return {
    eligible: false,
    zone: 0,
    distanceLabel: '> 45 km',
    areaHint: 'Outside Shiprocket Quick 45 km bike range'
  };
}

export function isWestBengalPincode(pincode) {
  return /^7[0-4]\d{4}$/.test(String(pincode || '').trim());
}

export function getTierForCategory(category) {
  const code = CATEGORY_TO_TIER[String(category || '').trim()] || 'S';
  return PARCEL_TIERS[code] || PARCEL_TIERS.S;
}

export function computeParcelProfile(items) {
  const list = Array.isArray(items) && items.length > 0
    ? items
    : [{ category: 'Cables, Adapters & Accessories', qty: 1, price: 0 }];

  const rank = { S: 1, M: 2, L: 3, XL: 4 };
  let maxTier = PARCEL_TIERS.S;
  let totalActualKg = 0;
  let totalUnits = 0;
  let subtotal = 0;

  for (const item of list) {
    const tier = getTierForCategory(item.category);
    const qty = Math.max(1, Math.round(Number(item.qty) || 1));
    if (rank[tier.code] > rank[maxTier.code]) {
      maxTier = tier;
    }
    totalActualKg += tier.unitWeightKg * qty;
    totalUnits += qty;
    subtotal += Number(item.lineTotal ?? Number(item.price || 0) * qty);
  }

  const billedWeightKg = Math.max(
    maxTier.unitWeightKg,
    Math.ceil(totalActualKg * 2) / 2
  );
  const extraHalfKgSlabs = Math.max(
    0,
    Math.round((billedWeightKg - maxTier.unitWeightKg) * 2)
  );
  // Multi-box extra packaging padding if customer orders 3+ items in one parcel
  const multiBoxPackExtra = totalUnits > 2 ? Math.min(30, (totalUnits - 2) * 10) : 0;

  return {
    tier: maxTier,
    tierCode: maxTier.code,
    tierLabel: maxTier.label,
    totalUnits,
    billedWeightKg,
    extraHalfKgSlabs,
    packagingFee: maxTier.packagingFee + multiBoxPackExtra,
    subtotal,
    dimensions: {
      length: maxTier.lengthCm,
      breadth: maxTier.breadthCm,
      height: maxTier.heightCm,
      weight: billedWeightKg
    }
  };
}

export function computeShippingQuote({
  items,
  subtotalOverride = null,
  pincode = '',
  deliveryMode = 'Shiprocket Standard Delivery',
  paymentMethod = 'UPI / Instant QR'
}) {
  const parcel = computeParcelProfile(items);
  const subtotal = subtotalOverride !== null ? Number(subtotalOverride) : parcel.subtotal;
  const pin = String(pincode || '').trim();
  const hasValidPin = /^\d{6}$/.test(pin);
  // Default to West Bengal rate when PIN isn't entered yet, and recalculate once 6 digits entered
  const inWestBengal = !hasValidPin || isWestBengalPincode(pin);

  const tier = parcel.tier;
  const stdBaseCourier = inWestBengal ? tier.wbBaseCourier : tier.indiaBaseCourier;
  const extraPerSlab = inWestBengal ? tier.wbExtraHalfKg : tier.indiaExtraHalfKg;
  const standardCourierFee = stdBaseCourier + parcel.extraHalfKgSlabs * extraPerSlab;

  const isCod = paymentMethod === 'Cash on Delivery (COD)';
  // Shiprocket COD handling fee (~3% or ₹45 min, + 18% GST)
  const codSurcharge = isCod ? Math.round(Math.max(45, subtotal * 0.03) * 1.18) : 0;

  const standardPrepaidTotal = standardCourierFee + parcel.packagingFee;
  const standardCodTotal = standardPrepaidTotal + codSurcharge;

  // Same-Day (Shiprocket Quick) check
  const zoneInfo = getSameDayZoneInfo(pin);
  const weightAllowedForQuick = parcel.billedWeightKg <= 5.0;
  const sameDayEligible =
    tier.sameDayAllowed && weightAllowedForQuick && zoneInfo.eligible;

  let sameDayReason = '';
  if (!tier.sameDayAllowed || !weightAllowedForQuick) {
    sameDayReason = 'Unavailable for heavy/XL parcels (> 5 kg) — Standard Courier required';
  } else if (!hasValidPin) {
    sameDayReason = 'Enter 6-digit PIN above to check Shiprocket Quick 45 km eligibility';
  } else if (!zoneInfo.eligible) {
    sameDayReason = `Not available for PIN ${pin} (outside Shiprocket Quick 45 km limit from 741249)`;
  } else {
    sameDayReason = `✓ Shiprocket Quick eligible (${zoneInfo.distanceLabel} • ${zoneInfo.areaHint})`;
  }

  const quickBaseCourier = zoneInfo.eligible
    ? (tier.sameDayCourierByZone[zoneInfo.zone] || 299)
    : (tier.sameDayCourierByZone[1] || 149);
  const sameDayCourierFee =
    quickBaseCourier + (parcel.extraHalfKgSlabs > 0 ? parcel.extraHalfKgSlabs * 25 : 0);
  const sameDayPrepaidTotal = sameDayCourierFee + parcel.packagingFee;
  const sameDayTotal = sameDayPrepaidTotal + codSurcharge;

  const useSameDay = deliveryMode === 'Same-Day Bike Delivery' && sameDayEligible;
  const activeCourierFee = useSameDay ? sameDayCourierFee : standardCourierFee;
  const activeShippingTotal = useSameDay ? sameDayTotal : (isCod ? standardCodTotal : standardPrepaidTotal);

  return {
    parcelTier: parcel.tierCode,
    parcelLabel: parcel.tierLabel,
    billedWeightKg: parcel.billedWeightKg,
    dimensions: parcel.dimensions,
    packagingFee: parcel.packagingFee,
    codSurcharge,
    inWestBengal,
    hasValidPin,
    zoneLabel: !hasValidPin
      ? 'Estimated (WB Base)'
      : inWestBengal
        ? 'West Bengal Regional'
        : 'All-India Zone',
    standardPrepaidTotal,
    standardCodTotal,
    standardSelectedTotal: isCod ? standardCodTotal : standardPrepaidTotal,
    sameDayEligible,
    sameDayReason,
    sameDayDistanceLabel: zoneInfo.distanceLabel,
    sameDayPrepaidTotal,
    sameDayTotal,
    activeDeliveryMode: useSameDay ? 'Same-Day Bike Delivery' : 'Shiprocket Standard Delivery',
    activeCourierFee,
    activeShippingTotal
  };
}
