const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function positiveId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function validPhone(phone) {
  const digits = phone.replace(/\D/g, "");
  return (
    /^[+()\d\s-]+$/.test(phone) && digits.length >= 7 && digits.length <= 15
  );
}

export function validateRoomName(req, res, next) {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name || name.length > 80) {
    return res
      .status(400)
      .json({ error: "Room name must be 1–80 characters." });
  }

  req.roomName = name;
  return next();
}

export function validateJoin(req, res, next) {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  const phone =
    typeof req.body?.phone === "string" ? req.body.phone.trim() : "";

  if (!name || name.length > 40) {
    return res
      .status(400)
      .json({ error: "Enter a name between 1 and 40 characters." });
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 120) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }
  if (!validPhone(phone) || phone.length > 25) {
    return res
      .status(400)
      .json({ error: "Enter a valid phone number with 7–15 digits." });
  }

  req.joinDetails = { name, email, phone };
  return next();
}

export function validateWorkshopTitle(req, res, next) {
  const title =
    typeof req.body?.title === "string" ? req.body.title.trim() : "";
  if (!title || title.length > 80) {
    return res
      .status(400)
      .json({ error: "Workshop title must be 1–80 characters." });
  }

  req.workshopTitle = title;
  return next();
}

export function validateWorkshopId(req, res, next) {
  const workshopId = positiveId(req.params.workshopId);
  if (!workshopId) {
    return res.status(400).json({ error: "Invalid workshop." });
  }

  req.workshopId = workshopId;
  return next();
}

export function validateRoleBody(req, res, next) {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const capacity = Number(req.body?.capacity);
  if (!name || name.length > 40) {
    return res
      .status(400)
      .json({ error: "Role name must be 1–40 characters." });
  }
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 99) {
    return res
      .status(400)
      .json({ error: "Seats must be a whole number from 1 to 99." });
  }

  req.role = { name, capacity };
  return next();
}

export function validateRoleIds(req, res, next) {
  const workshopId = positiveId(req.params.workshopId);
  const roleId = positiveId(req.params.roleId);
  if (!workshopId || !roleId) {
    return res.status(400).json({ error: "Invalid role." });
  }

  req.workshopId = workshopId;
  req.roleId = roleId;
  return next();
}

export function validateRoleId(req, res, next) {
  const roleId = Number(req.params.id);
  if (!Number.isInteger(roleId) || roleId <= 0) {
    return res.status(400).json({ error: "Invalid role." });
  }

  req.roleId = roleId;
  return next();
}
