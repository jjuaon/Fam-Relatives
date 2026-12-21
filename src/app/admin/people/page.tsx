import { redirect } from "next/navigation";

// The people list now lives on the settings page.
export default function PeopleRedirect() {
  redirect("/admin");
}
