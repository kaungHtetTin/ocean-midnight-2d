import { useEffect, useRef, useState } from "react";
import { SavePhoto } from "./SavePhoto";

export function HomeSavePhoto(props: { date: string; disabled: boolean }) {
  const slot = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const placeholder = slot.current;
    const content = bar.current;
    const navigation = document.querySelector(".bottom-nav");
    if (!placeholder || !content || !navigation) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const bounds = placeholder.getBoundingClientRect();
      const navBounds = navigation.getBoundingClientRect();
      const height = content.getBoundingClientRect().height;
      placeholder.style.height = `${height}px`;
      placeholder.style.setProperty("--save-left", `${bounds.left}px`);
      placeholder.style.setProperty("--save-width", `${bounds.width}px`);
      placeholder.style.setProperty("--save-bottom", `${window.innerHeight - navBounds.top}px`);
      // Wait until the whole action has scrolled into view above navigation.
      setPinned(window.scrollY > 0 && bounds.top + height <= navBounds.top + 1);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(placeholder);
    observer.observe(content);
    observer.observe(navigation);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div ref={slot} className="home-save-photo-slot">
      <div ref={bar} className={`home-save-photo-bar${pinned ? " is-pinned" : ""}`}>
        <SavePhoto {...props} />
      </div>
    </div>
  );
}
