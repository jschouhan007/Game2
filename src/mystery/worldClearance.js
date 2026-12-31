/**
 * Shared city naming constants and spatial tree-clearance exclusion corridors
 * covering ALL roads, highways, overpass bridges, crossing gates, Grand Prix
 * track, and outer perimeter express rail corridor across all three cities.
 */

export const CITY_NAMES = {
  city1: "Jeetu's World",
  city2: "Jaiuu's World",
  city3: 'Little Tokyo',
};

/**
 * Returns true if (x, z) is strictly clear of every highway, overpass bridge,
 * Grand Prix asphalt/gate corridor, outer express rail corridor, and city avenue.
 * Used by all builders before placing any tree/palm/shrub so ZERO trees ever
 * intersect a road, bridge, or railway track.
 */
export function isClearForTree(x, z, pad = 2.0) {
  // 1. North Overpass Bridge (City 1 <-> City 2 at x = 45, z = -102..-16)
  if (x > 45 - 8.2 - pad && x < 45 + 8.2 + pad && z > -106 - pad && z < -12 + pad) {
    return false;
  }

  // 2. Sakura Crossing Bridge (City 1 <-> City 3 at z = 30, x = -152..-68)
  if (x > -156 - pad && x < -64 + pad && z > 30 - 8.2 - pad && z < 30 + 8.2 + pad) {
    return false;
  }

  // 3. Friendship Highway (City 2 <-> City 3 ground level z = -112, x = -146..-98)
  if (x > -146 - pad && x < -98 + pad && z > -112 - 9.0 - pad && z < -112 + 9.0 + pad) {
    return false;
  }

  // 4. Outer Express Train Loop Corridor (ballast + clearance envelope)
  // South leg: z = 119, x in [-126..125]
  if (x > -128 - pad && x < 127 + pad && Math.abs(z - 119) < 4.8 + pad) return false;
  // North leg: z = -74, x in [-126..125]
  if (x > -128 - pad && x < 127 + pad && Math.abs(z - -74) < 4.8 + pad) return false;
  // West leg: x = -124, z in [-76..121]
  if (z > -78 - pad && z < 123 + pad && Math.abs(x - -124) < 4.8 + pad) return false;
  // East leg: x = 122.5, z in [-76..121]
  if (z > -78 - pad && z < 123 + pad && Math.abs(x - 122.5) < 4.8 + pad) return false;

  // 5. Grand Prix outer perimeter asphalt band (approx rectangle border)
  const inOuterGp = x > -115 - pad && x < 118 + pad && z > -67 - pad && z < 107 + pad;
  const inInnerSafe = x > -90 + pad && x < 91 - pad && z > -43 + pad && z < 84 - pad;
  if (inOuterGp && !inInnerSafe) return false;

  // 6. Jeetu's World main lane & east station approach
  if (x > -74 && x < 78 && z > 23.2 - pad && z < 36.8 + pad) return false;
  if (x > 116 - pad && x < 158 + pad && Math.abs(z) < 12 + pad) return false;

  // 7. Little Tokyo avenues & streets
  if (x >= -286 && x <= -132 && z >= -140 && z <= 70) {
    if (Math.abs(z - 30) < 8.5 + pad) return false;     // Sakura Dori
    if (Math.abs(z - -54) < 7.5 + pad) return false;    // Tori Ave
    if (Math.abs(z - -112) < 7.5 + pad) return false;   // Connector St
    if (Math.abs(x - -256) < 7.2 + pad) return false;   // West Alley
    if (Math.abs(x - -208) < 7.2 + pad) return false;   // Shrine Axis
    if (Math.abs(x - -164) < 7.8 + pad) return false;   // East Crossing
  }

  // 8. Jaiuu's World avenues & streets
  if (x >= -114 && x <= 114 && z >= -248 && z <= -92) {
    if (Math.abs(z - -102) < 8.2 + pad) return false;   // South Blvd
    if (Math.abs(z - -152) < 8.2 + pad) return false;   // Central Ave
    if (Math.abs(z - -202) < 8.2 + pad) return false;   // North Blvd
    if (Math.abs(x - -82) < 7.2 + pad) return false;
    if (Math.abs(x - -34) < 7.2 + pad) return false;
    if (Math.abs(x - 8) < 8.5 + pad) return false;      // Royal Axis
    if (Math.abs(x - 54) < 7.2 + pad) return false;
    if (Math.abs(x - 94) < 7.2 + pad) return false;
  }

  return true;
}
