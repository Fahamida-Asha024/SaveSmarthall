import { useEffect, useState } from "react";
import { getAdminProfile } from "../api/adminApi";

let cachedAdmin = null;
let pending = null;

export default function useCurrentAdmin() {
  const [admin, setAdmin] = useState(cachedAdmin);

  useEffect(() => {
    if (cachedAdmin) return;
    pending ??= getAdminProfile().then((profile) => {
      cachedAdmin = profile;
      return profile;
    });
    pending.then(setAdmin).catch(() => { pending = null; });
  }, []);

  return admin;
}