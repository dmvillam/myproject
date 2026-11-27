import type { Metadata } from "next";
import { UsersTable } from "@/components/users/UsersTable";
import { users } from "@/data/users";

export const metadata: Metadata = {
  title: "Usuarios",
};

export default function UsersPage() {
  return <UsersTable initialUsers={users} />;
}
