create table if not exists rooms (
  id serial primary key,
  code text not null unique,
  name text not null
);

create table if not exists workshops (
  id serial primary key,
  room_id integer not null references rooms (id) on delete cascade,
  title text not null
);

create table if not exists roles (
  id serial primary key,
  workshop_id integer not null references workshops (id) on delete cascade,
  name text not null,
  capacity integer not null check (capacity > 0)
);

create table if not exists members (
  id serial primary key,
  room_id integer not null references rooms (id) on delete cascade,
  name text not null,
  token_hash text not null unique
);

create table if not exists claims (
  role_id integer not null references roles (id) on delete cascade,
  member_id integer not null references members (id) on delete cascade,
  primary key (role_id, member_id)
);

create index if not exists claims_member_idx on claims (member_id);
