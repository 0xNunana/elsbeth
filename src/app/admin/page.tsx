"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Edit,
  Trash2,
  PlusCircle,
  Loader2,
  HomeIcon,
  LogOut,
} from "lucide-react";
import { getPosts, deletePost, getDrafts, deleteDraft } from "@/lib/posts";
import { revalidatePost } from "@/app/actions";
import { getIdToken } from "@/lib/firebase";
import { deleteImage } from "@/lib/images";
import { useEffect, useState } from "react";
import { Post } from "@/types";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";

type Row = Post & { status: "draft" | "published" };

export default function AdminDashboardPage() {
  const [posts, setPosts] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { user, signOut: firebaseSignOut } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await firebaseSignOut();
      toast.success("Logged out successfully.");
      router.push("/");
    } catch (error) {
      toast.error("Error logging out.");
    }
  };
  useEffect(() => {
    async function fetchPosts() {
      setLoading(true);
      try {
        const [drafts, published] = await Promise.all([
          getDrafts(),
          getPosts(),
        ]);
        setPosts([
          ...drafts.map((p) => ({ ...p, status: "draft" as const })),
          ...published.map((p) => ({ ...p, status: "published" as const })),
        ]);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load posts.");
      } finally {
        setLoading(false);
      }
    }
    fetchPosts();
  }, []);

  const handleDelete = async ({ id, status, cover }: Row) => {
    setDeletingId(id);
    try {
      if (status === "draft") {
        await deleteDraft(id);
      } else {
        await deletePost(id);
        await revalidatePost(await getIdToken(), id);
      }
      if (cover) void deleteImage(cover.url);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      toast.success("The post has been successfully deleted.");
    } catch (error) {
      toast.error("Failed to delete the post.");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className=" sm:hidden flex justify-between items-center border-b-2 border-border pb-4">
        <Link href="/" className="flex items-center">
          <HomeIcon className="mr-2 h-4 w-4" />
          Back to Home
        </Link>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          <span className="group-data-[collapsible=icon]:hidden">Logout</span>
        </Button>
      </div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-4xl md:text-5xl">
            Dashboard
          </h1>
          <p className="text-muted-foreground">Manage your creative works.</p>
        </div>
        <Button asChild>
          <Link href="/admin/create">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create New Post
          </Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Your Posts</CardTitle>
          <CardDescription>Your drafts and published works.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead className="hidden md:table-cell">
                  Date
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center text-muted-foreground"
                  >
                    No posts yet.
                  </TableCell>
                </TableRow>
              )}
              {posts.map((post) => (
                <TableRow key={post.id}>
                  <TableCell className="font-medium">
                    {post.title}
                    {post.status === "draft" && (
                      <Badge variant="secondary" className="ml-2">
                        Draft
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge variant="outline" className="capitalize">
                      {post.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {new Date(post.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" asChild>
                        <Link
                          href={`/admin/edit/${post.id}`}
                          aria-label="Edit Post"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            aria-label="Delete Post"
                            disabled={deletingId === post.id}
                          >
                            {deletingId === post.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will
                              permanently delete the post.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(post)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
