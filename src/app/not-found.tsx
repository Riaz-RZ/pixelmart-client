import { NotFoundState } from "@/components/states/not-found-state";

/** Global 404 (DESIGN_SYSTEM §10). API 404s reach here via `notFound()`. */
export default function NotFound() {
  return <NotFoundState />;
}
