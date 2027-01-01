import type { Post } from "../schemas";

export const userCount = 10;

export type Rows = {
  readonly posts: Array<Post>;
};
