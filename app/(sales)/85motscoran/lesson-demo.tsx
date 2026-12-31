"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const Room = () => <div className="my-5 h-[604px] rounded-[28px] border-2 border-[#E8E8E8]" />;
const MiniLesson = dynamic(() => import("./mini-lesson"), { ssr: false, loading: Room });

/** Loads the app's exercises only when the visitor gets close: the top of the page stays light. */
export function LessonDemo() {
  const [near, setNear] = useState(false);
  const spot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!spot.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "900px 0px" });
    io.observe(spot.current);
    return () => io.disconnect();
  }, []);

  return <div ref={spot} id="essai-app">{near ? <MiniLesson /> : <Room />}</div>;
}
