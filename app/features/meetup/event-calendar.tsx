import { useRef } from "react";
import { Link } from "react-router";
import { Icon } from "~/ui/icon";
import {
  dayLabel,
  monthLabel,
  shortMonthLabel,
  weekdays,
  type Calendar,
  type CalendarDay,
  type CalendarMonth,
} from "./calendar";
import styles from "./event-calendar.module.css";
import { eventsPath, type MeetupSummary } from "./meetup";

type EventCalendarProps = { calendar: Calendar; goingTo: readonly string[]; today: string };

const pathWith = (search: Record<string, string>) =>
  `${eventsPath}?${new URLSearchParams(search).toString()}`;

const countLabel = (count: number) => `${count} ${count === 1 ? "event" : "events"}`;

export function EventCalendar({ calendar, goingTo, today }: EventCalendarProps) {
  const { month, year, isShowingYear, selected } = calendar;
  const title = useRef<HTMLAnchorElement>(null);
  // The picked day stays picked while looking around.
  const kept: Record<string, string> = selected ? { date: selected.date } : {};
  const monthPath = (to: string) => pathWith({ ...kept, month: to });
  const yearPath = (to: string) => pathWith({ ...kept, month: to, view: "year" });
  const unit = isShowingYear ? "year" : "month";
  const pathOf = isShowingYear ? yearPath : monthPath;
  const previous = isShowingYear ? calendar.previousYear : calendar.previous;
  const next = isShowingYear ? calendar.nextYear : calendar.next;
  return (
    <nav className={styles.calendar} aria-label="Calendar">
      <div className={styles.heading}>
        <Link
          ref={title}
          className={styles.title}
          to={isShowingYear ? monthPath(month) : yearPath(month)}
          aria-expanded={isShowingYear}
          replace
          preventScrollReset
        >
          <span aria-live="polite">{isShowingYear ? month.slice(0, 4) : monthLabel(month)}</span>
          <span className="visually-hidden">
            , {isShowingYear ? "show the days" : "pick another month"}
          </span>
          <Icon name="expandMore" />
        </Link>
        <Arrow to={previous && pathOf(previous)} label={`Previous ${unit}`} icon="chevronLeft" />
        <Arrow to={next && pathOf(next)} label={`Next ${unit}`} icon="chevronRight" />
      </div>
      {isShowingYear ? (
        <Year
          year={year}
          current={month}
          pathOf={monthPath}
          onPick={() => title.current?.focus()}
        />
      ) : (
        <Month calendar={calendar} goingTo={goingTo} today={today} />
      )}
    </nav>
  );
}

type ArrowProps = { to: string | null; label: string; icon: "chevronLeft" | "chevronRight" };

function Arrow({ to, label, icon }: ArrowProps) {
  if (!to) {
    return (
      <span className={styles.arrow}>
        <Icon name={icon} />
      </span>
    );
  }
  return (
    <Link className={styles.arrow} to={to} replace preventScrollReset>
      <Icon name={icon} />
      <span className="visually-hidden">{label}</span>
    </Link>
  );
}

type YearProps = {
  year: readonly CalendarMonth[];
  current: string;
  pathOf: (month: string) => string;
  // The months go away, so the keyboard needs somewhere to go.
  onPick: () => void;
};

function Year({ year, current, pathOf, onPick }: YearProps) {
  return (
    <ol className={styles.year}>
      {year.map(({ month, eventCount, isInRange }) => (
        <li key={month}>
          {isInRange ? (
            <Link
              className={styles.month}
              to={pathOf(month)}
              onClick={onPick}
              aria-current={month === current || undefined}
              replace
              preventScrollReset
            >
              {shortMonthLabel(month)}
              {eventCount > 0 && <span className={styles.count}>{countLabel(eventCount)}</span>}
            </Link>
          ) : (
            <span className={styles.month}>{shortMonthLabel(month)}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

type Look = { isOff: boolean; isGoing: boolean; isWorkshop: boolean };

function lookOf(events: readonly MeetupSummary[], goingTo: readonly string[]): Look {
  const open = events.filter(({ isOver, isCancelled }) => !isOver && !isCancelled);
  return {
    isOff: open.length === 0,
    isGoing: open.some(({ id }) => goingTo.includes(id)),
    isWorkshop: events.some(({ isWorkshop }) => isWorkshop),
  };
}

const classesOf = ({ isOff, isGoing, isWorkshop }: Look) =>
  [styles.event, isOff && styles.off, isGoing && styles.going, isWorkshop && styles.workshop]
    .filter(Boolean)
    .join(" ");

function Month({ calendar, goingTo, today }: EventCalendarProps) {
  const { month, blanks, days, nextEvent, selected } = calendar;
  const looks = days
    .filter(({ events }) => events.length > 0)
    .map(({ events }) => lookOf(events, goingTo));
  return (
    <>
      <div className={styles.grid} aria-hidden="true">
        {weekdays.map((weekday) => (
          <span key={weekday} className={styles.weekday}>
            {weekday[0]}
          </span>
        ))}
      </div>
      <ol className={styles.grid} data-blanks={blanks}>
        {days.map((day) => (
          <li key={day.date}>
            <Day
              day={day}
              look={lookOf(day.events, goingTo)}
              isToday={day.date === today}
              isSelected={day.date === selected?.date}
            />
          </li>
        ))}
      </ol>
      {looks.length > 0 ? (
        <Legend looks={looks} />
      ) : (
        <p className={styles.empty}>
          No events in {monthLabel(month)}
          {month < today.slice(0, 7) ? ". " : " yet. "}
          {nextEvent && (
            <Link to={pathWith({ date: nextEvent })} preventScrollReset>
              See the next one
            </Link>
          )}
        </p>
      )}
    </>
  );
}

type DayProps = { day: CalendarDay; look: Look; isToday: boolean; isSelected: boolean };

// Only days with an event can be picked, so nobody lands on an empty one.
function Day({ day: { date, events }, look, isToday, isSelected }: DayProps) {
  const number = Number(date.slice(-2));
  const today = isToday ? styles.today : "";
  if (events.length === 0) return <span className={`${styles.day} ${today}`}>{number}</span>;
  const label = [
    dayLabel(date),
    countLabel(events.length),
    look.isGoing && "you’re going",
    look.isOff && "past or cancelled",
  ];
  return (
    // Pressing the picked day again shows every event.
    <Link
      className={`${styles.day} ${classesOf(look)} ${today}`}
      to={isSelected ? eventsPath : pathWith({ date })}
      aria-current={isSelected || undefined}
      aria-label={label.filter(Boolean).join(", ")}
      preventScrollReset
    >
      {number}
    </Link>
  );
}

// What the marks in this month mean. Screen readers hear it on each day.
function Legend({ looks }: { looks: readonly Look[] }) {
  const plain = { isOff: false, isGoing: false, isWorkshop: false };
  const entries = [
    {
      label: "Meetup",
      look: plain,
      isShown: looks.some((l) => !l.isOff && !l.isGoing && !l.isWorkshop),
    },
    {
      label: "Workshop",
      look: { ...plain, isWorkshop: true },
      isShown: looks.some((l) => l.isWorkshop),
    },
    {
      label: "You’re going",
      look: { ...plain, isGoing: true },
      isShown: looks.some((l) => l.isGoing),
    },
    {
      label: "Past or cancelled",
      look: { ...plain, isOff: true },
      isShown: looks.some((l) => l.isOff),
    },
  ];
  return (
    <ul className={styles.legend} aria-hidden="true">
      {entries
        .filter(({ isShown }) => isShown)
        .map(({ label, look }) => (
          <li key={label}>
            <span className={`${styles.mark} ${classesOf(look)}`} />
            {label}
          </li>
        ))}
    </ul>
  );
}
