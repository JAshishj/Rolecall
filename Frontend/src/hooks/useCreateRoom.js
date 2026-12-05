import { useMutation } from "@tanstack/react-query";
import { createRoom } from "../api/rooms.js";

export function useCreateRoom(options = {}) {
  return useMutation({
    mutationFn: (name) => createRoom(name),
    ...options,
  });
}
