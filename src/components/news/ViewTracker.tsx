"use client";

import { useEffect } from "react";

/** Compte une vue par article et par session de navigation. */
export default function ViewTracker({ articleId }: { articleId: string }) {
  useEffect(() => {
    const key = `article-vu:${articleId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    fetch(`/api/articles/${articleId}/view`, { method: "POST" }).catch(() => sessionStorage.removeItem(key));
  }, [articleId]);

  return null;
}
