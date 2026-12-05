import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { claimRole, releaseRole } from "../api/roles.js";
import { getBoard, joinRoom } from "../api/rooms.js";
import { BOARD_POLL_MS } from "../data/constants.js";

export function useBoard(roomCode, member, handlers = {}) {
  const queryClient = useQueryClient();
  const roomKey = ["room", roomCode];

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: roomKey });
  }

  const boardQuery = useQuery({
    queryKey: roomKey,
    queryFn: () => getBoard(roomCode),
    refetchInterval: (query) => (query.state.data ? BOARD_POLL_MS : false),
    retry: (failureCount, error) => error.status !== 404 && failureCount < 1,
  });

  const joinMutation = useMutation({
    mutationFn: (details) => joinRoom(roomCode, details),
    onSuccess: (data, details) => {
      handlers.onJoinSuccess?.(data, details);
      invalidate();
    },
    onError: (error) => handlers.onJoinError?.(error),
  });

  const claimMutation = useMutation({
    mutationFn: (role) => claimRole(role.id, member.token),
    onSuccess: (data, role) => {
      handlers.onClaimSuccess?.(data, role);
      invalidate();
    },
    onError: (error) => {
      handlers.onClaimError?.(error);
      invalidate();
    },
  });

  const releaseMutation = useMutation({
    mutationFn: (role) => releaseRole(role.id, member.token),
    onSuccess: (data, role) => {
      handlers.onReleaseSuccess?.(data, role);
      invalidate();
    },
    onError: (error) => {
      handlers.onReleaseError?.(error);
      invalidate();
    },
  });

  return { boardQuery, joinMutation, claimMutation, releaseMutation };
}
