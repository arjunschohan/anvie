import { notFound } from "next/navigation";

// Unknown paths under /en or /hi show the translated not-found page.
export default function CatchAll() {
  notFound();
}
