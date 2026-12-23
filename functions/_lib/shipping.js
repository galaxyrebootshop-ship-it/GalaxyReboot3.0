// functions/_lib/shipping.js
// Single source of truth for parcel weight/size rates, per-item free shipping,
// packaging + safety buffers (+₹30/+₹45/+₹60), COD fees, Doorstep Fitting fees (prepaid-only),
// and local Same-Day Express eligibility (max ~45 km from PIN 741249).

export const PARCEL_TIERS = {
  S: {
    code: 'S',
    label: 'Compact Box (≤ 0.5 kg)',
    unitWeightKg: 0.5,
    lengthCm: 18,
    breadthCm: 12,
    heightCm: 5,
    packagingFee: 30,
    wbBaseCourier: 69,
    indiaBaseCourier: 109,
    sameDayAllowed: true,
    sameDayCourierByZone: { 1: 119, 2: 199, 3: 299 }
  },
  M: {
    code: 'M',
    label: 'Medium Box (0.5–2 kg)',
    unitWeightKg: 1.5,
    lengthCm: 28,
    breadthCm: 22,
    heightCm: 12,
    packagingFee: 45,
    wbBaseCourier: 119,
    indiaBaseCourier: 179,
    sameDayAllowed: true,
    sameDayCourierByZone: { 1: 139, 2: 219, 3: 319 }
  },
  L: {
    code: 'L',
    label: 'Large Box (2–5 kg)',
    unitWeightKg: 3.5,
    lengthCm: 42,
    breadthCm: 32,
    heightCm: 12,
    packagingFee: 60,
    wbBaseCourier: 219,
    indiaBaseCourier: 319,
    sameDayAllowed: true,
    sameDayCourierByZone: { 1: 179, 2: 259, 3: 359 }
  },
  XL: {
    code: 'XL',
    label: 'Heavy Crate (> 5 kg)',
    unitWeightKg: 10.0,
    lengthCm: 58,
    breadthCm: 46,
    heightCm: 18,
    packagingFee: 60,
    wbBaseCourier: 544,
    indiaBaseCourier: 774,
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

// Local express delivery PIN coverage within ~45 km of Pickup Hub 741249 (Haringhata, Nadia)
const SAME_DAY_ZONE_1_PINS = new Set([
  '741249', '741221', '741246', '741252', '741257',
  '741234', '741235', '741250', '741251',
  '741222', '741223', '741224', '741245', '741253',
  '743145', '743134', '743135', '743136'
]);

const SAME_DAY_ZONE_2_PINS = new Set([
  '741201', '741202', '741204', '741232', '741233', '741238', '741247', '741248', '741255', '741256',
  '743263', '743222', '743221', '743262', '743248',
  '743165', '743166', '743123', '743126', '743127', '743128',
  '700120', '700121', '700122', '700123', '700124', '700125', '700126', '700127', '700128', '700129', '700130', '700131'
]);

const SAME_DAY_ZONE_3_PINS = new Set([
  '743235', '741101', '741102', '741103',
  '700028', '700030', '700051', '700052', '700055', '700059', '700065', '700074', '700079', '700080', '700081', '700091',
  '700101', '700102', '700110', '700111', '700112', '700113', '700114', '700115', '700116', '700117', '700118', '700119', '700132', '700135', '700136', '700156', '700157'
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
    areaHint: 'Outside 45 km express bike range'
  };
}

export function isWestBengalPincode(pincode) {
  const clean = String(pincode || '').trim();
  if (!/^7[0-4]\d{4}$/.test(clean)) return false;
  const p3 = Number(clean.slice(0, 3));
  // Exclude Sikkim (737xxx) and Andaman & Nicobar (744xxx)
  if (p3 === 737 || p3 === 744) return false;
  return true;
}

export function getTierForCategory(category) {
  const code = CATEGORY_TO_TIER[String(category || '').trim()] || 'S';
  return PARCEL_TIERS[code] || PARCEL_TIERS.S;
}

export function getTierForWeight(weightKg) {
  if (weightKg > 5.0) return PARCEL_TIERS.XL;
  if (weightKg > 2.0) return PARCEL_TIERS.L;
  if (weightKg > 0.5) return PARCEL_TIERS.M;
  return PARCEL_TIERS.S;
}

export function computeInstallationFee(subtotal, wantInstall) {
  if (!wantInstall || Number(subtotal) <= 0) return 0;
  const sub = Number(subtotal);
  if (sub < 10000) return 500;
  return Math.min(2500, Math.round((sub * 0.05) / 50) * 50);
}

export function computeParcelProfile(items) {
  const list = Array.isArray(items) && items.length > 0
    ? items
    : [{ category: 'Cables, Adapters & Accessories', qty: 1, price: 0, weight_kg: 0, free_shipping: 0 }];

  const rank = { S: 1, M: 2, L: 3, XL: 4 };
  let maxCatTier = PARCEL_TIERS.S;
  let totalActualKg = 0;
  let billableKg = 0;
  let billableUnits = 0;
  let totalUnits = 0;
  let subtotal = 0;
  let freeItemCount = 0;

  for (const item of list) {
    const catTier = getTierForCategory(item.category);
    const customKg = Number(item.weight_kg);
    const itemKg = Number.isFinite(customKg) && customKg > 0 ? customKg : catTier.unitWeightKg;
    const qty = Math.max(1, Math.round(Number(item.qty) || 1));
    const isFreeShip = Number(item.free_shipping) === 1;

    totalActualKg += itemKg * qty;
    totalUnits += qty;
    subtotal += Number(item.lineTotal ?? Number(item.price || 0) * qty);

    if (isFreeShip) {
      freeItemCount += qty;
    } else {
      billableKg += itemKg * qty;
      billableUnits += qty;
      const effTier = Number.isFinite(customKg) && customKg > 0 ? getTierForWeight(itemKg) : catTier;
      if (rank[effTier.code] > rank[maxCatTier.code]) {
        maxCatTier = effTier;
      }
    }
  }

  const allFreeShipping = billableUnits === 0 && totalUnits > 0;
  const billedWeightKg = allFreeShipping
    ? 0
    : Math.max(0.5, Math.ceil(billableKg * 2) / 2);
  const weightTier = allFreeShipping ? PARCEL_TIERS.S : getTierForWeight(billedWeightKg);
  const activeTier = rank[weightTier.code] >= rank[maxCatTier.code] ? weightTier : maxCatTier;

  const extraHalfKgSlabs = allFreeShipping
    ? 0
    : Math.max(0, Math.round((billedWeightKg - 0.5) * 2));
  const multiBoxPackExtra = billableUnits > 2 ? Math.min(30, (billableUnits - 2) * 10) : 0;
  const packagingFee = allFreeShipping ? 0 : activeTier.packagingFee + multiBoxPackExtra;

  // Real physical weight (used when pushing manifest silently)
  const manifestWeightKg = Math.max(0.5, Math.ceil(totalActualKg * 2) / 2);
  const manifestTier = getTierForWeight(manifestWeightKg);

  return {
    tier: activeTier,
    tierCode: activeTier.code,
    tierLabel: activeTier.label,
    allFreeShipping,
    freeItemCount,
    totalUnits,
    billableUnits,
    billedWeightKg,
    extraHalfKgSlabs,
    packagingFee,
    subtotal,
    dimensions: {
      length: manifestTier.lengthCm,
      breadth: manifestTier.breadthCm,
      height: manifestTier.heightCm,
      weight: manifestWeightKg
    }
  };
}

export function computeShippingQuote({
  items,
  subtotalOverride = null,
  pincode = '',
  deliveryMode = 'Standard Delivery',
  paymentMethod = 'UPI / Instant QR',
  wantInstall = false
}) {
  const parcel = computeParcelProfile(items);
  const subtotal = subtotalOverride !== null ? Number(subtotalOverride) : parcel.subtotal;
  const pin = String(pincode || '').trim();
  const hasValidPin = /^\d{6}$/.test(pin);
  const inWestBengal = !hasValidPin || isWestBengalPincode(pin);

  const isCod = paymentMethod === 'Cash on Delivery (COD)';
  const codSurcharge = isCod ? Math.round(Math.max(45, subtotal * 0.03) * 1.18) : 0;

  // Weight-based Standard courier charges (+₹25 WB / +₹35 All-India per extra 0.5kg slab)
  const standardCourierFee = parcel.allFreeShipping
    ? 0
    : (inWestBengal ? 69 : 109) + parcel.extraHalfKgSlabs * (inWestBengal ? 25 : 35);

  const standardPrepaidTotal = parcel.allFreeShipping ? 0 : standardCourierFee + parcel.packagingFee;
  const standardCodTotal = standardPrepaidTotal + codSurcharge;

  // Local Same-Day Express check (≤ 45 km & ≤ 5 kg)
  const zoneInfo = getSameDayZoneInfo(pin);
  const maxParcelKg = parcel.allFreeShipping ? parcel.dimensions.weight : parcel.billedWeightKg;
  const weightAllowedForQuick = parcel.tier.sameDayAllowed && maxParcelKg <= 5.0;
  const sameDayEligible = weightAllowedForQuick && zoneInfo.eligible;

  let sameDayReason = '';
  if (!weightAllowedForQuick) {
    sameDayReason = 'Unavailable for heavy items (> 5 kg) — Standard Delivery selected';
  } else if (!hasValidPin) {
    sameDayReason = 'Enter 6-digit PIN above to check Same-Day availability';
  } else if (!zoneInfo.eligible) {
    sameDayReason = `Same-Day Express not available for PIN ${pin} (over 45 km away)`;
  } else {
    sameDayReason = `✓ Same-Day Express available for PIN ${pin} (${zoneInfo.distanceLabel})`;
  }

  const quickZoneBase = zoneInfo.eligible
    ? (parcel.tier.sameDayCourierByZone[zoneInfo.zone] || 299)
    : 119;
  const quickExtraSlabs = Math.max(0, Math.round((Math.max(0.5, maxParcelKg) - 0.5) * 2));
  const quickPackFee = parcel.allFreeShipping ? 0 : parcel.packagingFee;
  const sameDayCourierFee = quickZoneBase + quickExtraSlabs * 20;
  const sameDayPrepaidTotal = sameDayCourierFee + quickPackFee;
  const sameDayTotal = sameDayPrepaidTotal + codSurcharge;

  const isStandardRequested = deliveryMode !== 'Same-Day Bike Delivery';
  const useSameDay = !isStandardRequested && deliveryMode === 'Same-Day Bike Delivery' && sameDayEligible;

  const activeCourierFee = useSameDay ? sameDayCourierFee : standardCourierFee;
  const activeShippingTotal = useSameDay ? sameDayTotal : (isCod ? standardCodTotal : standardPrepaidTotal);
  const installationFee = computeInstallationFee(subtotal, wantInstall);

  return {
    parcelTier: parcel.tierCode,
    parcelLabel: parcel.tierLabel,
    allFreeShipping: parcel.allFreeShipping,
    billedWeightKg: parcel.billedWeightKg,
    dimensions: parcel.dimensions,
    packagingFee: useSameDay ? quickPackFee : parcel.packagingFee,
    codSurcharge,
    installationFee,
    inWestBengal,
    hasValidPin,
    zoneLabel: !hasValidPin ? 'West Bengal Base' : inWestBengal ? 'West Bengal' : 'All-India',
    standardPrepaidTotal,
    standardCodTotal,
    standardSelectedTotal: isCod ? standardCodTotal : standardPrepaidTotal,
    sameDayEligible,
    sameDayReason,
    sameDayDistanceLabel: zoneInfo.distanceLabel,
    sameDayPrepaidTotal,
    sameDayTotal,
    activeDeliveryMode: useSameDay ? 'Same-Day Bike Delivery' : 'Standard Delivery',
    activeCourierFee,
    activeShippingTotal
  };
}
