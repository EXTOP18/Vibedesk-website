import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "./login";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "สมัครสมาชิก · VibeDesk Service" },
      { name: "description", content: "สร้างบัญชี VibeDesk Service" },
    ],
  }),
  component: () => <AuthForm mode="register" />,
});
