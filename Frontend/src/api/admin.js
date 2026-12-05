import { adminRequest } from "./client.js";

export function getAdminRoom(code, token) {
  return adminRequest(code, token, "");
}

export function createWorkshop(code, token, title) {
  return adminRequest(code, token, "/workshops", {
    method: "POST",
    body: JSON.stringify({ title }),
  });
}

export function addRole(code, token, workshopId, role) {
  return adminRequest(code, token, `/workshops/${workshopId}/roles`, {
    method: "POST",
    body: JSON.stringify(role),
  });
}

export function deleteRole(code, token, workshopId, roleId) {
  return adminRequest(code, token, `/workshops/${workshopId}/roles/${roleId}`, {
    method: "DELETE",
  });
}

export function deleteWorkshop(code, token, workshopId) {
  return adminRequest(code, token, `/workshops/${workshopId}`, {
    method: "DELETE",
  });
}
