import { useEffect, useState } from "react";

function storageKey(code) {
  return `rolecall:${code.toUpperCase()}`;
}

function readMember(code) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(code))) || null;
  } catch {
    return null;
  }
}

export function useStoredMember(code) {
  const [member, setMember] = useState(() => readMember(code));

  useEffect(() => {
    setMember(readMember(code));
  }, [code]);

  function saveMember(nextMember) {
    localStorage.setItem(storageKey(code), JSON.stringify(nextMember));
    setMember(nextMember);
  }

  function forgetMember() {
    localStorage.removeItem(storageKey(code));
    setMember(null);
  }

  return { member, saveMember, forgetMember };
}
