import { request } from "./client.js";

export function getBoard(code) {
  return request(`/api/rooms/${encodeURIComponent(code)}`);
}

export function createRoom(name) {
  return request("/api/rooms", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function joinRoom(code, member) {
  return request(`/api/rooms/${encodeURIComponent(code)}/join`, {
    method: "POST",
    body: JSON.stringify(member),
  });
}
