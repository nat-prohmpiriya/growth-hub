/**
 * Opportunity score — how much SEO upside a keyword has.
 *
 * The sweet spot is a query with MANY impressions but a position that is NOT
 * yet top-3: it means Google already shows us for it, but we're on page 1's
 * bottom / page 2. A little content usually pushes those onto page 1 → big
 * traffic win. Already-top-3 = little upside; position > 30 = too far to be
 * cheap. Score simply weights impressions by how good the "strike zone" is.
 */

export interface Scoreable {
  impressions: number;
  position: number;
}

export function opportunityScore({ impressions, position }: Scoreable): number {
  if (!position || position < 3 || position > 30) return 0; // top already / too far
  // strike zone 6–20 (page-1-bottom / page-2) is the cheapest to improve
  const weight = position >= 6 && position <= 20 ? 1 : 0.4;
  return Math.round(impressions * weight);
}

export type OpportunityTier = "high" | "medium" | "low";

export function opportunityTier(score: number): OpportunityTier {
  if (score >= 500) return "high";
  if (score >= 100) return "medium";
  return "low";
}
