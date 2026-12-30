import { useState } from "react";
import { EditForm } from "~/features/editing/edit-form";
import styles from "~/features/editing/edit-form.module.css";
import type { Problem } from "~/features/editing/problems";
import { topicGroups, type Topic } from "~/features/topics/topics";
import { Chips } from "~/ui/chips";
import { ChoiceGroup } from "~/ui/choice-group";
import { OptionCards } from "~/ui/option-cards";
import { TextField } from "~/ui/text-field";
import {
  DESCRIPTION_MAX,
  isMeetupChanged,
  NEW_VENUE,
  TITLE_MAX,
  TOPICS_MAX,
  VENUE_ADDRESS_MAX,
  VENUE_DIRECTIONS_MAX,
  VENUE_NAME_MAX,
  WIFI_NETWORK_MAX,
  WIFI_PASSWORD_MAX,
  type MeetupAnswers,
  type MeetupErrors,
} from "./meetup-answers";
import fields from "./meetup-form.module.css";
import type { Organiser, Venue } from "./organise";
import { PosterField } from "./poster-field";

export type MeetupFormResult = {
  // What was typed, for a page that loads again without scripts.
  answers?: MeetupAnswers;
  errors?: MeetupErrors;
  problem?: Problem;
};

type MeetupFormProps = {
  title: string;
  intro: string;
  back: { to: string; label: string };
  action: string;
  save: string;
  answers: MeetupAnswers;
  // A copy can be saved as it is.
  isCopy?: boolean;
  posterUrl: string | null;
  // The date in Nairobi, such as "2027-01-24".
  today: string;
  // Sent with a new meetup, so sending it twice doesn't create two.
  draftKey?: string;
  chapters: readonly { id: string; name: string }[];
  venues: readonly Venue[];
  topics: readonly Topic[];
  // The other organisers.
  team: readonly Organiser[];
  result?: MeetupFormResult;
};

export function MeetupForm({
  answers: given,
  isCopy = false,
  posterUrl,
  today,
  draftKey,
  chapters,
  venues,
  topics,
  team,
  result,
  ...page
}: MeetupFormProps) {
  // Renders the form again, which checks whether it changed.
  const [, setPosters] = useState(0);
  // The organiser who's here isn't listed, so they don't count as unticked.
  const teamIds = team.map(({ id }) => id);
  const saved = { ...given, organiserIds: given.organiserIds.filter((id) => teamIds.includes(id)) };
  const answers = result?.answers ?? saved;
  const errors = result?.errors ?? {};
  return (
    <EditForm
      {...page}
      hasFile
      isChanged={(form) => isCopy || isMeetupChanged(saved, form)}
      result={result}
    >
      {draftKey && <input type="hidden" name="draftKey" value={draftKey} />}
      <section className={styles.group}>
        <h2>Poster</h2>
        <PosterField
          saved={posterUrl}
          error={errors.poster}
          onChange={() => setPosters((count) => count + 1)}
        />
      </section>
      <section className={styles.group}>
        <h2>About</h2>
        <TextField
          name="title"
          label="Title"
          required
          defaultValue={answers.title}
          maxLength={TITLE_MAX}
          autoComplete="off"
          error={errors.title}
        />
        <TextField
          name="description"
          label="Description"
          multiline
          required
          defaultValue={answers.description}
          maxLength={DESCRIPTION_MAX}
          hint="What it’s about, and who it’s for"
          error={errors.description}
        />
        <Chips
          name="chapterId"
          label="Chapter"
          small
          pickOne
          required
          hint="Its members hear about it when you announce it"
          options={chapters.map(({ id, name }) => ({ value: id, label: name }))}
          defaultValues={[answers.chapterId]}
          error={errors.chapterId}
        />
      </section>
      <section className={styles.group}>
        <h2>Date and time</h2>
        <TextField
          name="date"
          label="Date"
          type="date"
          min={today}
          required
          defaultValue={answers.date}
          hint="Times are in East Africa Time"
          error={errors.date}
        />
        <div className={fields.times}>
          <TextField
            name="start"
            label="Starts"
            type="time"
            required
            defaultValue={answers.start}
            error={errors.start}
          />
          <TextField
            name="end"
            label="Ends"
            type="time"
            required
            defaultValue={answers.end}
            error={errors.end}
          />
          <TextField
            name="doors"
            label="Doors open"
            type="time"
            defaultValue={answers.doors}
            hint="If it’s before the start"
            error={errors.doors}
          />
        </div>
      </section>
      <section className={`${styles.group} ${fields.place}`}>
        <h2>Place</h2>
        <Chips
          name="place"
          label="In person or online"
          hideLabel
          pickOne
          options={[
            { value: "IN_PERSON", label: "In person" },
            { value: "ONLINE", label: "Online" },
          ]}
          defaultValues={[answers.isOnline ? "ONLINE" : "IN_PERSON"]}
        />
        <div className={fields.online}>
          <TextField
            name="joinUrl"
            label="Link to join"
            type="url"
            autoComplete="off"
            defaultValue={answers.joinUrl}
            hint="Only shown to people who are going"
            error={errors.joinUrl}
          />
        </div>
        <div className={fields.inPerson}>
          <OptionCards
            name="venueId"
            label="Venue"
            small
            options={[
              ...venues.map(({ id, name, address }) => ({
                value: id,
                title: name,
                description: address,
              })),
              { value: NEW_VENUE, title: "Another venue", description: "Add its name and address" },
            ]}
            defaultValue={answers.venueId}
            error={errors.venueId}
          />
          <div className={fields.newVenue}>
            <TextField
              name="venueName"
              label="Venue name"
              required
              autoComplete="off"
              defaultValue={answers.venueName}
              maxLength={VENUE_NAME_MAX}
              error={errors.venueName}
            />
            <TextField
              name="venueAddress"
              label="Address"
              required
              autoComplete="off"
              defaultValue={answers.venueAddress}
              maxLength={VENUE_ADDRESS_MAX}
              hint="Building, street and area"
              error={errors.venueAddress}
            />
            <TextField
              name="venueDirections"
              label="Directions"
              multiline
              defaultValue={answers.venueDirections}
              maxLength={VENUE_DIRECTIONS_MAX}
              hint="Such as the floor, parking, or an ID for the gate"
              error={errors.venueDirections}
            />
            <TextField
              name="venueMapUrl"
              label="Map link"
              type="url"
              autoComplete="off"
              defaultValue={answers.venueMapUrl}
              error={errors.venueMapUrl}
            />
          </div>
          <input type="hidden" name="venueIdBefore" value={answers.venueId} />
          <input type="hidden" name="wifiNetworkBefore" value={answers.wifiNetwork} />
          <input type="hidden" name="wifiPasswordBefore" value={answers.wifiPassword} />
          <div className={fields.times}>
            <TextField
              name="wifiNetwork"
              label="Wi-Fi name"
              autoComplete="off"
              defaultValue={answers.wifiNetwork}
              maxLength={WIFI_NETWORK_MAX}
              hint="Only for this meetup. Leave both empty to use the venue’s."
              error={errors.wifiNetwork}
            />
            <TextField
              name="wifiPassword"
              label="Wi-Fi password"
              autoComplete="off"
              defaultValue={answers.wifiPassword}
              maxLength={WIFI_PASSWORD_MAX}
              hint="Only people who are going see it"
              error={errors.wifiPassword}
            />
          </div>
        </div>
        <TextField
          name="capacity"
          label="Seats"
          type="number"
          min="1"
          defaultValue={answers.capacity}
          hint="Leave it empty for no limit. When it’s full, others join a waitlist."
          error={errors.capacity}
        />
      </section>
      <section className={styles.group}>
        <h2>Topics</h2>
        {errors.topicIds && <p className={fields.error}>{errors.topicIds}</p>}
        <TopicChips topics={topics} picked={answers.topicIds} hasError={Boolean(errors.topicIds)} />
      </section>
      <section className={styles.group}>
        <h2>Organisers</h2>
        {team.length > 0 ? (
          <Chips
            name="organiserIds"
            label="Who’s organising it with you?"
            small
            hint="They can edit, announce and cancel it too"
            options={team.map(({ id, displayName }) => ({ value: id, label: displayName }))}
            defaultValues={answers.organiserIds}
            error={errors.organiserIds}
          />
        ) : (
          <p className={fields.quiet}>You’re the only organiser so far.</p>
        )}
      </section>
    </EditForm>
  );
}

type TopicChipsProps = { topics: readonly Topic[]; picked: readonly string[]; hasError: boolean };

// One group around all of them, so the limit counts topics in every category.
function TopicChips({ topics, picked, hasError }: TopicChipsProps) {
  const [count, setCount] = useState(picked.length);
  return (
    <div
      onChange={({ currentTarget }) =>
        setCount(currentTarget.querySelectorAll("input:checked").length)
      }
    >
      <ChoiceGroup
        label={`${count} of up to ${TOPICS_MAX} picked`}
        small
        error={count > TOPICS_MAX && !hasError ? `Pick up to ${TOPICS_MAX} topics` : undefined}
      >
        <div className={fields.topics}>
          {topicGroups(topics).map((group) => (
            <Chips
              key={group.label}
              name="topicIds"
              label={group.label}
              small
              options={group.topics.map(({ id, name }) => ({ value: id, label: name }))}
              defaultValues={picked}
            />
          ))}
        </div>
      </ChoiceGroup>
    </div>
  );
}
