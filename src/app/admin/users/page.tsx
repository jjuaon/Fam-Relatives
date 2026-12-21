import { redirect } from "next/navigation";

// Users are a tab on the settings page.
export default function UsersRedirect() {
  redirect("/admin?tab=users");
}
