import { redirect } from "next/navigation";

import { STORIES } from "@/lib/stories/config";

/** The site has one page for now. Its future home page (the list of episodes) will live here. */
export default function StoriesHome() {
  redirect(`${STORIES.base}/soutenir`);
}
