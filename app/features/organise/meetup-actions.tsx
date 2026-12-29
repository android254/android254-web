import type { ReactNode } from "react";
import { Form, useNavigation } from "react-router";
import { Button } from "~/ui/button";
import { InlineNote } from "~/ui/inline-note";
import { PopoverDialog } from "~/ui/popover-dialog";
import {
  managePath,
  type ManagedMeetup,
  type MeetupAction,
  type MeetupActionResult,
} from "./organise";

type Emphasis = "filled" | "text" | "danger";

type ConfirmActionProps = {
  meetup: ManagedMeetup;
  action: MeetupAction;
  // The button on the page.
  label: string;
  emphasis: Emphasis;
  title: string;
  text: ReactNode;
  // The button in the dialog.
  confirm: string;
  keep?: string;
  // What to say when the backend refuses it.
  refused: string;
  result?: MeetupActionResult;
};

function ConfirmAction(props: ConfirmActionProps) {
  const { meetup, action, label, emphasis, title, text, confirm, keep = "Not now" } = props;
  const isSending = useNavigation().formData?.get("intent") === action;
  const id = `${action}-meetup`;
  const result = props.result?.action === action ? props.result : undefined;
  const reasons: Record<MeetupActionResult["problem"], string> = {
    failed: "Check your connection and try again.",
    signedOut: "You’re signed out. Sign in and try again.",
    refused: props.refused,
  };
  const problem = result && !isSending && (
    <InlineNote tone="error" title="That didn’t work">
      {reasons[result.problem]}
    </InlineNote>
  );
  return (
    <>
      <Button emphasis={emphasis} popoverTarget={id}>
        {label}
      </Button>
      <PopoverDialog id={id} title={title} text={text} problem={problem}>
        <Form method="post" action={managePath(meetup.id)}>
          <Button emphasis="text" popoverTarget={id}>
            {keep}
          </Button>
          <Button
            type="submit"
            name="intent"
            value={action}
            emphasis={emphasis === "filled" ? "filled" : "danger"}
            busy={isSending}
          >
            {confirm}
          </Button>
        </Form>
      </PopoverDialog>
    </>
  );
}

type ActionProps = { meetup: ManagedMeetup; result?: MeetupActionResult };

export const PublishMeetup = (props: ActionProps) => (
  <ConfirmAction
    {...props}
    action="publish"
    label="Publish"
    emphasis="filled"
    title="Publish this meetup?"
    text="Anyone can see it and RSVP. Nobody is notified until you announce it."
    confirm="Publish"
    refused="Its start time has passed, or someone published it already. Check the date."
  />
);

export const AnnounceMeetup = (props: ActionProps) => (
  <ConfirmAction
    {...props}
    action="announce"
    label="Announce it"
    emphasis="filled"
    title="Announce this meetup?"
    text="Everyone in the chapter gets a notification. You can only do this once."
    confirm="Send it"
    refused="It was announced already, or it has started."
  />
);

export const CancelMeetup = (props: ActionProps) => (
  <ConfirmAction
    {...props}
    action="cancel"
    label="Cancel meetup"
    emphasis="text"
    title="Cancel this meetup?"
    text="Everyone who’s going or on the waitlist is told. It stays on the site, marked as cancelled. You can’t undo this."
    confirm="Cancel meetup"
    keep="Keep it"
    refused="It was cancelled already, or it has ended."
  />
);

export const RemoveMeetup = (props: ActionProps) => (
  <ConfirmAction
    {...props}
    action="remove"
    label="Remove"
    emphasis="text"
    title="Remove this meetup?"
    text={
      <>
        <strong>{props.meetup.title}</strong> will be gone for good, with its poster.
      </>
    }
    confirm="Remove"
    keep="Keep it"
    refused="Someone has RSVP’d, so cancel it instead. That tells them too."
  />
);
