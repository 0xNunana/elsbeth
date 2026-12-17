import { NotFoundMessage } from "@/components/not-found-message";

// notFound() inside public pages (e.g. a deleted post): the (public) layout
// already provides the header, footer and <main>.
export default function PublicNotFound() {
  return <NotFoundMessage />;
}
