"use client";

import { useEffect } from "react";
import { Alignment, Fit, Layout, useRive } from "@rive-app/react-canvas";

/** Koji breathes, and nods each time `nods` goes up. */
export default function KojiCanvas({ nods }: { nods: number }) {
  const { rive, RiveComponent } = useRive({
    src: "/animations/okok.riv",
    animations: ["breath loop"],
    autoplay: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
  });

  useEffect(() => {
    if (!rive || nods === 0) return;
    rive.stop("breath loop");
    rive.scrub("yup", 0);
    rive.play("yup");
    const t = setTimeout(() => rive.play("breath loop"), 1400);
    return () => clearTimeout(t);
  }, [rive, nods]);

  return <RiveComponent role="img" aria-label="Koji" />;
}
