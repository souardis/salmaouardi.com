import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Experience from "@/components/sections/Experience";
import Skills from "@/components/sections/Skills";
import Projects from "@/components/sections/Projects";
import Education from "@/components/sections/Education";
import Blog from "@/components/sections/Blog";
import { formatDate, getPublishedPosts, toPreview } from "@/lib/blog";

export default function Home() {
  // Published posts only: drafts never reach the homepage, not even in the page source.
  const posts = getPublishedPosts()
    .slice(0, 6)
    .map((p) => ({ ...toPreview(p), dateLabel: formatDate(p.date, "en"), dateLabelFr: formatDate(p.date, "fr") }));

  return (
    <main>
      <Hero />
      <About />
      <Experience />
      <Skills />
      <Projects />
      <Education />
      <Blog posts={posts} />
    </main>
  );
}
