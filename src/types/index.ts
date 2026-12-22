// An image stored in Vercel Blob, shown at the top of a post, on its card
// and in share previews.
export type Cover = {
  url: string;
  pathname: string;
  alt: string;
  width: number;
  height: number;
};

export type Post = {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  type: "poem" | "story" | "blog";
  createdAt: string;
  likes: number;
  dislikes: number;
  cover: Cover | null;
};

export type User = {
  uid: string;
  name: string | null;
  email: string | null;
  avatar: string | null;
};

export type Notification = {
  email: string;
  createdAt: string;
  // false until the subscriber clicks the confirmation link.
  confirmed: boolean;
};
