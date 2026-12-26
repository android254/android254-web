import { DeleteAccount } from "~/features/legal/delete-account";
import { legalMeta } from "~/features/legal/meta";

export function meta() {
  return legalMeta(
    "Delete your account",
    "How to delete your Android254 account and data, in the app or by writing to us.",
  );
}

export default function DeleteAccountPage() {
  return <DeleteAccount />;
}
