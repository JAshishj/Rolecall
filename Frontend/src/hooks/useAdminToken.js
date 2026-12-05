import { useState } from "react";

const storageKey = (code) => `rolecall-admin:${code.toUpperCase()}`;

export function readAdminToken(code) {
  try {
    return localStorage.getItem(storageKey(code)) || "";
  } catch {
    return "";
  }
}

export function saveAdminToken(code, token) {
  localStorage.setItem(storageKey(code), token);
}

export function clearAdminToken(code) {
  localStorage.removeItem(storageKey(code));
}

export function useAdminToken(code) {
  const [token, setToken] = useState(() => readAdminToken(code));

  function saveToken(value) {
    saveAdminToken(code, value);
    setToken(value);
  }

  function clearToken() {
    clearAdminToken(code);
    setToken("");
  }

  return { token, saveToken, clearToken };
}
