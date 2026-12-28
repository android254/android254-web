import type { ReactNode } from "react";
import { useNavigation } from "react-router";
import { initialsOf, photoUrlOf } from "~/core/viewer";
import { Avatar } from "~/ui/avatar";
import { Button } from "~/ui/button";
import { ChoiceGroup } from "~/ui/choice-group";
import { Chips } from "~/ui/chips";
import { InlineNote } from "~/ui/inline-note";
import { StatusBadge } from "~/ui/status-badge";
import { TextField } from "~/ui/text-field";
import styles from "./panel-fields.module.css";
import { isActive, type PanelMember, type PanelRole, type Talk } from "./talk";
import type { TalkErrors } from "./talk-answers";

export type MemberSearch = { query: string; members: readonly PanelMember[] };

const roles = [
  { value: "PANELIST", label: "Panelist" },
  { value: "MODERATOR", label: "Moderator" },
];

const roleNames = { PANELIST: "Panelist", MODERATOR: "Moderator" };

const statusNames = {
  PENDING: "Invited",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  EXPIRED: "Expired",
};

type PanelFieldsProps = {
  talk: Talk;
  savedRole: PanelRole;
  errors: TalkErrors;
  search?: MemberSearch;
};

export function PanelFields({ talk, savedRole, errors, search }: PanelFieldsProps) {
  const sending = useNavigation().formData?.get("intent");
  const active = talk.panelists.filter(isActive);
  const invitedIds = active.map(({ member }) => member.id);
  const found = search?.members.filter(({ id }) => !invitedIds.includes(id));

  return (
    <>
      {/* Saves a request when the role hasn’t changed. */}
      <input type="hidden" name="savedRole" value={savedRole} />
      <Chips
        label="Your role"
        name="ownRole"
        pickOne
        options={roles}
        defaultValues={[talk.ownRole]}
      />
      {talk.panelists.length > 0 && (
        <section aria-labelledby="invited">
          <h2 className={styles.heading} id="invited">
            Invited speakers
          </h2>
          <ul className={styles.people}>
            {talk.panelists.map(({ member, role, status }) => (
              <Person key={member.id} member={member} details={roleNames[role]}>
                <StatusBadge
                  label={statusNames[status]}
                  tone={status === "ACCEPTED" ? "success" : "neutral"}
                />
              </Person>
            ))}
          </ul>
        </section>
      )}
      <ChoiceGroup label="Invite a speaker" overline={`${active.length + 1} of 5 speakers`}>
        <div className={styles.invite}>
          <Chips
            label="Invite as"
            small
            name="inviteRole"
            pickOne
            options={roles}
            defaultValues={["PANELIST"]}
          />
          <div className={styles.search}>
            <TextField
              name="member"
              label="Search members by name"
              defaultValue={search?.query}
              autoComplete="off"
              error={errors.search}
            />
            <Button
              type="submit"
              name="intent"
              value="search"
              emphasis="tonal"
              busy={sending === "search"}
              formNoValidate
            >
              Search
            </Button>
          </div>
          <div role="status">
            {found?.length === 0 && (
              <p className={styles.details}>
                No members match this name. Check the spelling and try again.
              </p>
            )}
            {found && found.length > 0 && (
              <p className="visually-hidden">
                {found.length === 1 ? "1 member found" : `${found.length} members found`}
              </p>
            )}
          </div>
          {found && found.length > 0 && (
            <ul className={styles.people} aria-label="Members found">
              {found.map((member) => (
                <Person key={member.id} member={member} details={member.headline}>
                  <Button
                    type="submit"
                    name="intent"
                    value={`invite:${member.id}`}
                    emphasis="outlined"
                    busy={sending === `invite:${member.id}`}
                    formNoValidate
                  >
                    Invite
                    <span className="visually-hidden"> {member.displayName}</span>
                  </Button>
                </Person>
              ))}
            </ul>
          )}
        </div>
      </ChoiceGroup>
      <InlineNote title="Panel needs a moderator and 2 to 4 invited speakers">
        Reviewers see the panel once every invited speaker has accepted. Invites expire in 7 days.
      </InlineNote>
    </>
  );
}

type PersonProps = { member: PanelMember; details?: string | null; children: ReactNode };

function Person({ member, details, children }: PersonProps) {
  return (
    <li className={styles.person}>
      <Avatar
        initials={initialsOf(member.displayName)}
        photoUrl={photoUrlOf(member.avatarUrl)}
        size="large"
      />
      <div className={styles.about}>
        <p className={styles.name}>{member.displayName}</p>
        {details && <p className={styles.details}>{details}</p>}
      </div>
      {children}
    </li>
  );
}
