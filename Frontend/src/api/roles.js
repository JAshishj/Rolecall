import { request } from "./client.js";

export function claimRole(roleId, token) {
  return request(`/api/roles/${roleId}/claim`, {
    method: "POST",
    headers: { "x-member-token": token },
  });
}

export function releaseRole(roleId, token) {
  return request(`/api/roles/${roleId}/claim`, {
    method: "DELETE",
    headers: { "x-member-token": token },
  });
}
