import { useEffect, useRef, useState } from "react";
export function usePages(filter: string, size: number, total: number) {
  const [page, setPage] = useState({ filter, limit: size });
  const limit = page.filter === filter ? page.limit : size;
  const target = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (page.filter !== filter) setPage({ filter, limit: size });
    const button = target.current;
    if (!button || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setPage({ filter, limit: limit + size });
        }
      },
      { rootMargin: "0px 0px 400px 0px" },
    );
    observer.observe(button);
    return () => observer.disconnect();
  }, [filter, page.filter, limit, size, total]);
  const more =
    limit < total ? (
      <button
        className="load-more"
        ref={target}
        onClick={() => setPage({ filter, limit: limit + size })}
      >
        載入更多
      </button>
    ) : null;
  return { limit, more };
}
