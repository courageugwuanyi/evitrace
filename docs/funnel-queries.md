# Activation funnel SQL pack (CEO T9)

First-party queries against `public.product_events` (and related tables). Run in the Supabase SQL editor.

**Cadence:** twice per week during the 14-day acquisition window (e.g. Mon + Thu).  
**Wedge denominator:** `role_intent = 'junior_to_mid'`. Percentages are directional until ≥10 wedge `signup_completed`.

**Emitters (client `track()`):**

| Event | When |
|-------|------|
| `landing_view` / `primary_cta_clicked` | Marketing landing |
| `signup_started` / `signup_completed` | Auth + path chips |
| `framework_set` | Junior→Mid starter apply |
| `evidence_created` | Evidence insert (`props.is_first`) |
| `manager_invite_sent` | Settings → Generate invite link (`props.invite_id`) |
| `manager_review_action` | Manager saves match/status on engineer evidence (`user_id` = manager) |
| `paid_beta_requested` | Paid-beta form |

Production app: `https://evitrace.vercel.app`  
Migration: `supabase/migrations/202607200900_gtm_activation_events_and_intent.sql`

---

## 0. Health check (run first)

```sql
-- Table exists + recent volume
select event, count(*) as n, max(created_at) as last_at
from public.product_events
where created_at > now() - interval '14 days'
group by 1
order by n desc;
```

If this errors with "relation does not exist", apply the GTM migration before anything else.

---

## 1. Demand (14d)

Success: ≥20 wedge signups **or** ≥5 product-activated (framework + first evidence).

```sql
-- Wedge signups (N)
select count(distinct user_id) as wedge_signups
from public.product_events
where event = 'signup_completed'
  and props->>'role_intent' = 'junior_to_mid'
  and created_at > now() - interval '14 days';

-- Product-activated in window (framework_set + first evidence)
with wedge as (
  select distinct user_id
  from public.product_events
  where event = 'signup_completed'
    and props->>'role_intent' = 'junior_to_mid'
    and created_at > now() - interval '14 days'
),
fw as (
  select distinct user_id
  from public.product_events
  where event = 'framework_set'
    and created_at > now() - interval '14 days'
),
ev as (
  select distinct user_id
  from public.product_events
  where event = 'evidence_created'
    and (props->>'is_first')::boolean is true
    and created_at > now() - interval '14 days'
)
select count(*) as product_activated
from wedge w
join fw using (user_id)
join ev using (user_id);
```

---

## 2. Activation (week 1, need n≥10)

Success: ≥40% of wedge signups get `framework_set` **and** first evidence within 7 days of signup.

```sql
with wedge as (
  select user_id, min(created_at) as signed_up_at
  from public.product_events
  where event = 'signup_completed'
    and props->>'role_intent' = 'junior_to_mid'
    and created_at > now() - interval '14 days'
  group by 1
),
activated as (
  select w.user_id
  from wedge w
  where exists (
      select 1 from public.product_events e
      where e.user_id = w.user_id
        and e.event = 'framework_set'
        and e.created_at <= w.signed_up_at + interval '7 days'
    )
    and exists (
      select 1 from public.product_events e
      where e.user_id = w.user_id
        and e.event = 'evidence_created'
        and e.created_at <= w.signed_up_at + interval '7 days'
    )
)
select
  (select count(*) from wedge) as wedge_n,
  (select count(*) from activated) as activated_n,
  round(
    100.0 * (select count(*) from activated)
      / nullif((select count(*) from wedge), 0),
    1
  ) as activation_pct;
```

---

## 3. Credibility loop

Success: ≥25% of activated send invite; ≥50% of those invites get a review within 14 days.

```sql
with wedge as (
  select distinct user_id
  from public.product_events
  where event = 'signup_completed'
    and props->>'role_intent' = 'junior_to_mid'
    and created_at > now() - interval '14 days'
),
activated as (
  select w.user_id
  from wedge w
  where exists (
      select 1 from public.product_events e
      where e.user_id = w.user_id and e.event = 'framework_set'
    )
    and exists (
      select 1 from public.product_events e
      where e.user_id = w.user_id and e.event = 'evidence_created'
    )
),
invited as (
  select distinct a.user_id
  from activated a
  join public.product_events e on e.user_id = a.user_id
  where e.event = 'manager_invite_sent'
),
reviewed as (
  select distinct i.user_id
  from invited i
  -- manager_review_action is logged as the manager user_id; stitch via engineer_id or invite_id
  where exists (
    select 1
    from public.product_events e
    where e.event = 'manager_review_action'
      and (
        e.props->>'engineer_id' = i.user_id::text
        or e.props->>'invite_id' in (
          select pe.props->>'invite_id'
          from public.product_events pe
          where pe.user_id = i.user_id
            and pe.event = 'manager_invite_sent'
            and pe.props ? 'invite_id'
        )
        or e.created_at > (
          select min(pe.created_at)
          from public.product_events pe
          where pe.user_id = i.user_id and pe.event = 'manager_invite_sent'
        )
      )
  )
)
select
  (select count(*) from activated) as activated_n,
  (select count(*) from invited) as invited_n,
  round(
    100.0 * (select count(*) from invited)
      / nullif((select count(*) from activated), 0),
    1
  ) as invite_pct_of_activated,
  (select count(*) from reviewed) as reviewed_n,
  round(
    100.0 * (select count(*) from reviewed)
      / nullif((select count(*) from invited), 0),
    1
  ) as review_pct_of_invites;
```

---

## 4. Habit (week 2)

Success: ≥30% of wedge users with `weekly_active_log` in week 2 after signup.

```sql
with wedge as (
  select user_id, min(created_at) as signed_up_at
  from public.product_events
  where event = 'signup_completed'
    and props->>'role_intent' = 'junior_to_mid'
    and created_at > now() - interval '28 days'
  group by 1
),
week2 as (
  select w.user_id
  from wedge w
  where exists (
    select 1 from public.product_events e
    where e.user_id = w.user_id
      and e.event = 'weekly_active_log'
      and e.created_at >= w.signed_up_at + interval '7 days'
      and e.created_at <  w.signed_up_at + interval '14 days'
  )
)
select
  (select count(*) from wedge) as wedge_n,
  (select count(*) from week2) as week2_active_n,
  round(
    100.0 * (select count(*) from week2)
      / nullif((select count(*) from wedge), 0),
    1
  ) as week2_habit_pct;
```

---

## 5. Paid-beta interest (28d)

Success: ≥3 `paid_beta_requested` **or** ≥1 invoice (invoice is out of band until Stripe).

```sql
select count(*) as paid_beta_events
from public.product_events
where event = 'paid_beta_requested'
  and created_at > now() - interval '28 days';

select count(*) as paid_beta_rows,
       count(*) filter (where status = 'confirmed') as confirmed
from public.paid_beta_requests
where created_at > now() - interval '28 days';
```

---

## 6. Top-of-funnel (landing → signup)

```sql
with bounds as (
  select now() - interval '14 days' as since
)
select
  count(*) filter (where event = 'landing_view') as landing_views,
  count(*) filter (where event = 'primary_cta_clicked') as cta_clicks,
  count(*) filter (where event = 'signup_started') as signup_started,
  count(*) filter (where event = 'signup_completed') as signup_completed
from public.product_events, bounds
where created_at > bounds.since;
```

---

## 7. Day-0 timing sample (manual smoke aid)

After a cold account smoke, paste the user_id and check step gaps:

```sql
-- replace :uid
select event, created_at, props
from public.product_events
where user_id = :uid
order by created_at;

-- Gaps from signup (targets: framework ≤3m, evidence ≤5m, invite ≤2m after evidence)
with s as (
  select min(created_at) as t0
  from public.product_events
  where user_id = :uid and event = 'signup_completed'
)
select
  e.event,
  e.created_at,
  extract(epoch from (e.created_at - s.t0)) / 60.0 as minutes_from_signup
from public.product_events e, s
where e.user_id = :uid
  and e.event in ('framework_set', 'evidence_created', 'manager_invite_sent')
order by e.created_at;
```

---

## 2×/week checklist

Copy into a note or calendar:

- [ ] Run §0 health check (events flowing?)
- [ ] Run §1 demand + §2 activation
- [ ] Run §3 credibility if invites exist
- [ ] Run §5 paid-beta if form is live
- [ ] Note sample size vs ≥10 denominator rule
- [ ] If demand fails by day 7 (&lt;10 signups): consider message rewrite / channels before ads

**Skip for now (CEO HOLD):** admin funnel UI, PostHog mirror, Stripe invoices.
