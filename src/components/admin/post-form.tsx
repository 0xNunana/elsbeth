"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import type { Post } from "@/types";

import {
  createDraft,
  createPost,
  publishDraft,
  updateDraft,
  updatePost,
} from "@/lib/posts";
import { PostContent } from "@/components/post-content";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { revalidatePost } from "@/app/actions";
import { getIdToken } from "@/lib/firebase";
import { Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { CoverImageField } from "@/components/admin/cover-image-field";
import { deleteImage } from "@/lib/images";
import type { Cover } from "@/types";
import { toast } from "sonner";

const formSchema = z.object({
  title: z
    .string()
    .min(3, { message: "Title must be at least 3 characters long." }),
  content: z
    .string()
    .min(10, { message: "Content must be at least 10 characters long." }),
  type: z.enum(["poem", "story", "blog"]),
  excerpt: z
    .string()
    .min(10, { message: "Excerpt must be at least 10 characters long." })
    .max(150, { message: "Excerpt must be at most 150 characters long." }),
});

type PostFormProps = {
  post?: Post;
  status?: "draft" | "published";
};

type FormValues = z.infer<typeof formSchema>;

export function PostForm({ post, status }: PostFormProps) {
  const router = useRouter();
  const isDraft = status === "draft";
  const isPublished = !!post && !isDraft;

  const [pendingAction, setPendingAction] = useState<
    "publish" | "draft" | null
  >(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: post?.title || "",
      content: post?.content || "",
      type: post?.type || "poem",
      excerpt: post?.excerpt || "",
    },
  });

  const contentValue = useWatch({ control: form.control, name: "content" });

  // The cover lives outside the zod form: it's uploaded as soon as it's
  // picked, before the post is saved.
  const savedCoverUrl = post?.cover?.url ?? null;
  const [cover, setCover] = useState<Cover | null>(post?.cover ?? null);
  const [coverAltError, setCoverAltError] = useState<string>();
  // Images uploaded in this editing session and not saved anywhere yet.
  const unsaved = useRef(new Set<string>());

  const changeCover = (next: Cover | null) => {
    if (next && next.url !== cover?.url && next.url !== savedCoverUrl) {
      unsaved.current.add(next.url);
    }
    // Replacing or removing an image that was only uploaded in this session:
    // nothing refers to it, so delete it now.
    if (cover && cover.url !== next?.url && unsaved.current.has(cover.url)) {
      unsaved.current.delete(cover.url);
      void deleteImage(cover.url);
    }
    if (next?.alt.trim()) setCoverAltError(undefined);
    setCover(next);
  };

  async function run(action: "publish" | "draft", save: () => Promise<string>) {
    setPendingAction(action);
    try {
      const id = await save();
      // The saved post now points at the new cover (or none): drop the old file.
      if (savedCoverUrl && savedCoverUrl !== cover?.url) void deleteImage(savedCoverUrl);
      if (cover) unsaved.current.delete(cover.url);
      if (action === "publish") await revalidatePost(await getIdToken(), id);
      router.push("/admin");
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPendingAction(null);
    }
  }

  const coverReadyToPublish = () => {
    if (cover && !cover.alt.trim()) {
      setCoverAltError("Add alt text for the cover image before publishing.");
      toast.error("Add alt text for the cover image before publishing.");
      return false;
    }
    return true;
  };

  const onPublish = (formValues: FormValues) => {
    if (!coverReadyToPublish()) return;
    const values = { ...formValues, cover: cover && { ...cover, alt: cover.alt.trim() } };
    return run("publish", async () => {
      if (isPublished) {
        await updatePost(post.id, values);
        toast.success("Post updated!");
        return post.id;
      }
      if (post) {
        await publishDraft(post.id, values);
        toast.success("Draft published!");
        return post.id;
      }
      const id = await createPost(values);
      toast.success("Post published!");
      return id;
    });
  };

  // Drafts can be incomplete, so only the title is required to save one.
  const onSaveDraft = async () => {
    if (!(await form.trigger("title"))) return;
    const values = { ...form.getValues(), cover };
    await run("draft", async () => {
      if (post) {
        await updateDraft(post.id, values);
        toast.success("Draft saved.");
        return post.id;
      }
      const id = await createDraft(values);
      toast.success("Draft saved.");
      return id;
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-3xl font-normal">
          {isPublished ? "Edit Post" : isDraft ? "Edit Draft" : "Create New Post"}
        </CardTitle>
        <CardDescription>
          {isPublished
            ? "Make changes to your existing post."
            : isDraft
            ? "Keep working on this draft, or publish it when it's ready."
            : "Draft a new poem, story, or blog entry."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form
            onSubmit={(event) => form.handleSubmit(onPublish)(event)}
            className="space-y-8"
          >
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Whispers of the Dawn" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <CoverImageField
              value={cover}
              onChange={changeCover}
              altError={coverAltError}
            />
            <FormField
              control={form.control}
              name="excerpt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Excerpt</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="A short summary of the post..."
                      {...field}
                      rows={3}
                    />
                  </FormControl>
                  <FormDescription>
                    A short, catchy summary for the post card.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Content</FormLabel>
                  <Tabs defaultValue="write">
                    <TabsList>
                      <TabsTrigger value="write">Write</TabsTrigger>
                      <TabsTrigger value="preview">Preview</TabsTrigger>
                    </TabsList>
                    <TabsContent value="write">
                      <FormControl>
                        <Textarea
                          placeholder="The sun, a painter with a gentle hand..."
                          {...field}
                          rows={15}
                        />
                      </FormControl>
                    </TabsContent>
                    <TabsContent
                      value="preview"
                      className="min-h-[20rem] rounded-md border p-4"
                    >
                      {contentValue.trim() ? (
                        <PostContent content={contentValue} />
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Nothing to preview yet.
                        </p>
                      )}
                    </TabsContent>
                  </Tabs>
                  <FormDescription>
                    Supports Markdown: *italic*, **bold**, # headings, &gt;
                    quotes, and links. Line breaks are kept as written.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a post type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="poem">Poem</SelectItem>
                      <SelectItem value="story">Story</SelectItem>
                      <SelectItem value="blog">Blog</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" disabled={pendingAction !== null}>
                {pendingAction === "publish" && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isPublished ? "Update Post" : "Publish"}
              </Button>
              {!isPublished && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onSaveDraft}
                  disabled={pendingAction !== null}
                >
                  {pendingAction === "draft" && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Draft
                </Button>
              )}
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
