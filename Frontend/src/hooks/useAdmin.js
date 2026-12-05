import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addRole,
  createWorkshop,
  deleteRole,
  deleteWorkshop,
  getAdminRoom,
} from "../api/admin.js";

export function useAdmin(roomCode, token, handlers = {}) {
  const queryClient = useQueryClient();
  const adminKey = ["admin-room", roomCode];

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: adminKey });
  }

  const roomQuery = useQuery({
    queryKey: [...adminKey, token],
    queryFn: () => getAdminRoom(roomCode, token),
    enabled: Boolean(roomCode && token),
    retry: false,
  });

  const createWorkshopMutation = useMutation({
    mutationFn: (title) => createWorkshop(roomCode, token, title),
    onSuccess: (data, title) => {
      handlers.onWorkshopCreated?.(title);
      invalidate();
    },
    onError: (error) => handlers.onActionError?.(error),
  });

  const addRoleMutation = useMutation({
    mutationFn: ({ workshopId, role }) =>
      addRole(roomCode, token, workshopId, role),
    onSuccess: () => {
      handlers.onRoleAdded?.();
      invalidate();
    },
    onError: (error) => {
      handlers.onActionError?.(error);
      throw error;
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: ({ workshopId, roleId }) =>
      deleteRole(roomCode, token, workshopId, roleId),
    onSuccess: () => {
      handlers.onRoleDeleted?.();
      invalidate();
    },
    onError: (error) => {
      handlers.onActionError?.(error);
      throw error;
    },
  });

  const deleteWorkshopMutation = useMutation({
    mutationFn: (workshopId) => deleteWorkshop(roomCode, token, workshopId),
    onSuccess: () => {
      handlers.onWorkshopDeleted?.();
      invalidate();
    },
    onError: (error) => {
      handlers.onActionError?.(error);
      throw error;
    },
  });

  function clearAdminCache() {
    queryClient.removeQueries({ queryKey: adminKey });
  }

  return {
    roomQuery,
    createWorkshopMutation,
    addRoleMutation,
    deleteRoleMutation,
    deleteWorkshopMutation,
    clearAdminCache,
  };
}
