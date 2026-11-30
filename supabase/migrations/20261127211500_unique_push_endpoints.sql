begin;

with ranked_subscriptions as (
  select
    id,
    row_number() over (
      partition by endpoint
      order by updated_at desc, created_at desc, id desc
    ) as endpoint_rank
  from public.push_subscriptions
)
delete from public.push_subscriptions
where id in (
  select id
  from ranked_subscriptions
  where endpoint_rank > 1
);

alter table public.push_subscriptions
  drop constraint if exists push_subscriptions_user_id_endpoint_key;

alter table public.push_subscriptions
  add constraint push_subscriptions_endpoint_key unique (endpoint);

commit;
