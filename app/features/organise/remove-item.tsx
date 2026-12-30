import { Form, useNavigation } from "react-router";
import { Button } from "~/ui/button";
import { PopoverDialog } from "~/ui/popover-dialog";
import { agendaPath, type AgendaItem } from "./agenda";

type RemoveItemProps = {
  meetupId: string;
  item: Pick<AgendaItem, "id" | "title" | "isBreak">;
};

export function RemoveItem({ meetupId, item }: RemoveItemProps) {
  const isSending = useNavigation().formData?.get("intent") === "remove";
  return (
    <>
      <Button emphasis="text" popoverTarget="remove-item">
        Remove from the agenda
      </Button>
      <PopoverDialog
        id="remove-item"
        title="Remove this from the agenda?"
        text={
          <>
            <strong>{item.title}</strong> will be gone for good
            {item.isBreak && ", and everything after it moves earlier"}.
          </>
        }
      >
        <Form method="post" action={agendaPath(meetupId)}>
          <input type="hidden" name="sessionId" value={item.id} />
          <input type="hidden" name="kind" value={item.isBreak ? "break" : "session"} />
          <Button emphasis="text" popoverTarget="remove-item">
            Keep it
          </Button>
          <Button type="submit" name="intent" value="remove" emphasis="danger" busy={isSending}>
            Remove
          </Button>
        </Form>
      </PopoverDialog>
    </>
  );
}
