-- Seeds the demo room only when DEMO-1234 is absent.
-- Re-running this file keeps the existing room and any claims on it.
do $$
declare
  v_room_id integer;
  v_workshop_id integer;
begin
  select id into v_room_id from rooms where code = 'DEMO-1234';

  if v_room_id is null then
    insert into rooms (code, name)
    values ('DEMO-1234', 'ISTE Winter Workshops')
    returning id into v_room_id;
  end if;

  if not exists (select 1 from workshops where room_id = v_room_id) then
    insert into workshops (room_id, title)
    values (v_room_id, 'Figma Workshop: Designing Your First App')
    returning id into v_workshop_id;

    insert into roles (workshop_id, name, capacity)
    values
      (v_workshop_id, 'Explainer', 1),
      (v_workshop_id, 'PPT Creator', 2),
      (v_workshop_id, 'Volunteer', 3);
  end if;
end $$;
