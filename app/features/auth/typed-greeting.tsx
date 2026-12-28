import { useEffect, useState } from "react";
import styles from "./typed-greeting.module.css";

const HOLD_MILLIS = 4_000;
const TYPE_MILLIS = 90;
const DELETE_MILLIS = 45;

type Step = { text: string; millis: number };

function deleting(name: string): Step[] {
  return [...name].map((_, count) => ({
    text: name.slice(0, name.length - count - 1),
    millis: DELETE_MILLIS,
  }));
}

function typing(name: string): Step[] {
  return [...name].map((_, count) => ({ text: name.slice(0, count + 1), millis: TYPE_MILLIS }));
}

// One round: the first name, then the second, and back to the first. It repeats for as long as the
// page is open.
function stepsFor(first: string, second: string): Step[] {
  return [
    { text: first, millis: HOLD_MILLIS },
    ...deleting(first),
    ...typing(second),
    { text: second, millis: HOLD_MILLIS },
    ...deleting(second),
    ...typing(first),
  ];
}

type TypedGreetingProps = { greeting: string; names: readonly [string, string] };

// Goes inside a heading. Screen readers get the greeting with the first name, once.
export function TypedGreeting({ greeting, names: [first, second] }: TypedGreetingProps) {
  const [position, setPosition] = useState(0);
  const steps = stepsFor(first, second);
  const step = steps[position];
  const next = (position + 1) % steps.length;
  const wait = step?.millis;
  const isResting = wait === HOLD_MILLIS;

  useEffect(() => {
    if (wait === undefined) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setPosition(next), wait);
    return () => clearTimeout(timer);
  }, [next, wait]);

  return (
    <>
      <span className="visually-hidden">{`${greeting} ${first}`}</span>
      <span aria-hidden="true">
        {greeting}
        <span className={isResting ? `${styles.name} ${styles.resting}` : styles.name}>
          {step?.text}
        </span>
      </span>
    </>
  );
}
