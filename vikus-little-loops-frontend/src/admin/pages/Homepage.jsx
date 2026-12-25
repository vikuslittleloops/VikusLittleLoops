import { useQuery } from "@tanstack/react-query";
import { getHomepageSections } from "@/admin/lib/adminApi";
import { Area, Field, Input, Loaded, PageTitle } from "@/admin/components/AdminUI";
import { PhotoSection, Section, useSection } from "@/admin/components/Section";
import { heroText } from "@/content/home";

export default function Homepage() {
  const sections = useQuery({ queryKey: ["admin-homepage"], queryFn: getHomepageSections });
  return (
    <>
      <PageTitle title="Homepage" subtitle="The first words of the homepage, the moving line below them, and the photos of the Our Story page" />
      <Loaded query={sections}>
        {(list) => (
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Hero sections={list} />
            <Announcements sections={list} />
            <PhotoSection
              sections={list}
              id="about_creator"
              title="About — Creator Photos"
              hint="The first photo is the big portrait on the Our Story page, the second the small one on top of it."
              names={["Big photo", "Small photo"]}
            />
            <PhotoSection
              sections={list}
              id="about_gallery"
              title="About — Gallery"
              hint="Your work, packaging and little moments, as a gallery on the Our Story page."
            />
          </div>
        )}
      </Loaded>
    </>
  );
}

const STANDARD = heroText(null); // what the website says where nothing is filled in

function Hero({ sections }) {
  const s = useSection(
    sections,
    "hero",
    (row) => ({
      title: row?.title || "", subtitle: row?.subtitle || "",
      ...Object.fromEntries(["eyebrow", "title_accent", "cta_primary", "cta_secondary"].map((k) => [k, row?.content?.[k] || ""])),
    }),
    ({ title, subtitle, ...content }) => ({ title, subtitle, content }),
  );
  const box = (key, standard) => ({ value: s.value[key], placeholder: standard, onChange: (text) => s.change((v) => ({ ...v, [key]: text })) });
  return (
    <Section section={s} title="Hero" hint="The top of the homepage. An empty box shows the standard text you see in grey.">
      <div className="space-y-4">
        <Field label="Small line above the title"><Input {...box("eyebrow", STANDARD.eyebrow)} /></Field>
        <Field label="Title, line 1"><Input maxLength={200} {...box("title", STANDARD.title)} /></Field>
        <Field label="Title, line 2 (in pink)"><Input {...box("title_accent", STANDARD.accent)} /></Field>
        <Field label="Text below the title"><Area rows={3} maxLength={400} {...box("subtitle", STANDARD.subtitle)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First button"><Input {...box("cta_primary", STANDARD.primary)} /></Field>
          <Field label="Second button"><Input {...box("cta_secondary", STANDARD.secondary)} /></Field>
        </div>
      </div>
    </Section>
  );
}

function Announcements({ sections }) {
  const s = useSection(
    sections,
    "marquee",
    (row) => (row?.content?.items || []).join("\n"),
    (text) => ({ content: { items: text.split("\n").map((line) => line.trim()).filter(Boolean) } }),
  );
  return (
    <Section section={s} title="Announcement Bar" hint="The pink line that moves across the homepage. Leave it empty for the standard messages.">
      <Field label="Messages, one on each line">
        <Area rows={6} value={s.value} onChange={(text) => s.change(() => text)} placeholder={"Handmade in small batches\nFree gift wrapping\nMade to order in your colours"} />
      </Field>
    </Section>
  );
}
