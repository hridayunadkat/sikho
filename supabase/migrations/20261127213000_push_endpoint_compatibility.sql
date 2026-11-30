begin;

alter table public.push_subscriptions
  add constraint push_subscriptions_user_id_endpoint_key
  unique (user_id, endpoint);

commit;
