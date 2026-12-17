# Reputation, Reviews, Rankings and Badges

GET /rankings provides an all-time or current UTC month peer rating list with a minimum of three retained peer ratings. See [sorting and exclusions](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

The [v1 policy](../../backend/CLIENTS.md#points-and-badges) caps scores at 350 and keeps points separate from leaderboard placement. Score changes are reconciled on owner stats or history reads. Each revision records component balances and a signed delta. No likes, raw activity, recommendations or membership payments receive points. Evaluate fraud and rating distribution before adding new award categories.

## Future considerations

Reviews require eligible authenticated reviewer, no self-review, qualifying interaction policy, uniqueness per interaction where possible, history/edit rules, report/appeal and suspicious-pattern moderation. Do not imply transaction verification without evidence. Ranking considers review quality/authenticity, verified status, recency and meaningful activity with caps and anti-gaming controls; publish understandable methodology. Slices: all-time/monthly and city/state/industry/category with privacy thresholds. Badges (New, Verified, Trusted, Top Rated, Rising Entrepreneur, Premium, Industry Leader, Gold/Platinum) need explicit configurable criteria; premium badge expires with entitlement. Avoid implying accreditation. Audit rule changes and review bias/fairness.
