export const reputationRules = {
  version: 1,
  profile: 50,
  verification: 100,
  positiveRating: 4,
  perPositive: 20,
  maximumPositive: 10,
  trusted: { minimumReviews: 3, average: 4 },
  topRated: { minimumReviews: 5, average: 4.5 },
} as const;

export type Ratings = { count: number; average: number; positive: number };
export function ratingBadges({
  count,
  average,
}: Pick<Ratings, 'count' | 'average'>) {
  const { trusted, topRated } = reputationRules;
  const badges: string[] = [];
  if (count >= trusted.minimumReviews && average >= trusted.average)
    badges.push('trusted');
  if (count >= topRated.minimumReviews && average >= topRated.average)
    badges.push('top_rated');
  return badges;
}
export function score(complete: boolean, verified: boolean, ratings: Ratings) {
  const r = reputationRules;
  const profile = complete ? r.profile : 0;
  const verification = verified ? r.verification : 0;
  const reviews = Math.min(r.maximumPositive, ratings.positive) * r.perPositive;
  const badges = ratingBadges(ratings);
  if (complete) badges.push('profile_complete');
  if (verified) badges.push('business_profile_reviewed');
  return {
    version: r.version,
    profile,
    verification,
    reviews,
    total: profile + verification + reviews,
    badges,
  };
}
