// src/app/page.tsx
import { redirect } from "next/navigation";

export const metadata = {
  title: "Tender Management",
};

export default function RootPage() {
  // Always send users to the real login page
  redirect("/auth/login");
}
