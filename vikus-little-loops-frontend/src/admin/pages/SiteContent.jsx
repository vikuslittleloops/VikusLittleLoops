import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiEdit2, FiPlus, FiSave, FiTrash2 } from "react-icons/fi";
import { createFaq, deleteFaq, getFaqs, getHomepageSections, updateFaq } from "@/admin/lib/adminApi";
import { useUnsaved } from "@/admin/lib/unsaved";
import { Area, Button, Field, Heading, Input, Loaded, PageTitle, Panel, notify } from "@/admin/components/AdminUI";
import { Photos, UploadBox, useUpload, without } from "@/admin/components/Photos";
import { PhotoSection, Section, useSection } from "@/admin/components/Section";
import { ABOUT } from "@/content/pages";
import { FAQS } from "@/lib/seoContent";

export default function SiteContent() {
  const sections = useQuery({ queryKey: ["admin-homepage"], queryFn: getHomepageSections });
  return (
    <>
      <PageTitle title="Site Content" subtitle="Logo, photos and texts of the website. Each box is saved by itself." />
      <Loaded query={sections}>
        {(list) => (
          <div className="space-y-6">
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <Logo sections={list} />
              <PhotoSection sections={list} id="hero_slideshow" title="Top Slideshow" hint="The photos at the top of the homepage. They change every second, so 3 or 4 are enough." />
            </div>
            <PhotoSection sections={list} id="home_gallery" title="Homepage Gallery Strip" hint="“Fresh from the Atelier” on the homepage. The photos change every second, and the first 5 are also shown small." />
            <WhyChooseUs sections={list} />
            <AboutTexts sections={list} />
          </div>
        )}
      </Loaded>
      <Faqs />
    </>
  );
}

function Logo({ sections }) {
  const s = useSection(sections, "branding", (row) => row?.content?.logo_url || "", (logo_url) => ({ content: { logo_url } }));
  const up = useUpload((photo) => s.change(() => photo.url));
  return (
    <Section section={s} busy={up.busy} title="Logo" hint="Shown at the top of every page. A square or round picture works best.">
      {s.value
        ? <Photos photos={[s.value]} onRemove={() => s.change(() => "")} />
        : <UploadBox up={up} multiple={false} hint="Now: the shop's standard logo." />}
    </Section>
  );
}

const CARDS = [
  { title: "Handcrafted with Love", text: "Every single stitch is made with care and patience, ensuring you receive a premium, unique piece." },
  { title: "Brought to Life for You", text: "Gladly accepting custom orders to match your exact vision." },
  { title: "Smiles in Every Package", text: "Opening your order feels like receiving a warm hug." },
];

function WhyChooseUs({ sections }) {
  const s = useSection(
    sections,
    "why_choose_us",
    (row) => CARDS.map((_, i) => {
      const { title, text, photos } = row?.content?.items?.[i] || {};
      return { title: title || "", text: text || "", photos: photos || [] };
    }),
    (items) => ({ content: { items } }),
  );
  const [uploads, setUploads] = useState(0);
  const change = (i, fn) => s.change((cards) => cards.map((card, at) => (at === i ? { ...card, ...fn(card) } : card)));
  return (
    <Section section={s} busy={uploads > 0} title="Why Choose Us" hint="Three cards on the homepage. A card shows up to 2 photos; without one it shows an emoji. An empty box shows the text in grey.">
      <div className="grid gap-4 lg:grid-cols-3">
        {s.value.map((card, i) => <Card key={i} n={i + 1} card={card} standard={CARDS[i]} change={(fn) => change(i, fn)} track={setUploads} />)}
      </div>
    </Section>
  );
}

function Card({ n, card, standard, change, track }) {
  const up = useUpload((photo) => change((c) => ({ photos: [...c.photos, photo.url].slice(0, 2) })), track);
  return (
    <div className="space-y-4 rounded-xl border border-line p-4">
      <h3 className="text-sm font-semibold text-accent">Card {n}</h3>
      <Field label="Title"><Input value={card.title} placeholder={standard.title} onChange={(title) => change(() => ({ title }))} /></Field>
      <Field label="Text"><Area rows={4} value={card.text} placeholder={standard.text} onChange={(text) => change(() => ({ text }))} /></Field>
      <div>
        {card.photos.length < 2 && <UploadBox up={up} />}
        <Photos size="h-20 w-20" photos={card.photos} onRemove={(at) => change((c) => ({ photos: without(c.photos, at) }))} />
      </div>
    </div>
  );
}

function AboutTexts({ sections }) {
  const standard = ABOUT.creator;
  const s = useSection(
    sections,
    "about_texts",
    (row) => Object.fromEntries(["creator_kicker", "creator_heading", "creator_body", "creator_signature"].map((k) => [k, row?.content?.[k] || ""])),
    (content) => ({ content }),
  );
  const box = (key, text) => ({ value: s.value[key], placeholder: text, onChange: (v) => s.change((all) => ({ ...all, [key]: v })) });
  return (
    <Section section={s} title="About Page Texts" hint="About you, on the Our Story page. An empty box shows the text in grey.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Field label="Small line above"><Input {...box("creator_kicker", standard.kicker)} /></Field>
        <Field label="Heading"><Input {...box("creator_heading", standard.heading)} /></Field>
        <Field label="Your story" hint="An empty line starts a new paragraph" className="lg:col-span-2"><Area rows={9} {...box("creator_body", standard.paragraphs.join("\n\n"))} /></Field>
        <Field label="Signature" className="lg:col-span-2"><Area rows={2} {...box("creator_signature", standard.signature)} /></Field>
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------- questions on the Contact page
function Faqs() {
  const qc = useQueryClient();
  const faqs = useQuery({ queryKey: ["admin-faqs"], queryFn: getFaqs });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-faqs"] });

  // Until there are own questions, the website shows a standard list. Copying it
  // first means that changing one question doesn't make the others disappear.
  const copy = useMutation({
    mutationFn: async () => {
      const have = await getFaqs();
      for (const [i, [question, answer]] of FAQS.entries()) {
        if (!have.some((f) => f.question === question)) await createFaq({ question, answer, sort_order: i + 1 });
      }
    },
    onError: notify.error,
    onSettled: refresh,
  });

  return (
    <Panel className="mt-6" aria-label="Little FAQs">
      <Heading hint="Questions and answers on the Contact page">Little FAQs</Heading>
      <Loaded query={faqs}>
        {(list) => (list.length && !copy.isPending ? (
          <ul className="space-y-4">
            {copy.isError && <li><Button look="soft" onClick={() => copy.mutate()}>Copy the rest of the standard questions</Button></li>}
            {list.map((f) => <li key={f.id}><Faq faq={f} refresh={refresh} /></li>)}
            <li><Faq refresh={refresh} /></li>
          </ul>
        ) : (
          <>
            <ul className="mb-5 space-y-3 text-sm">
              {FAQS.map(([question, answer]) => <li key={question}><b className="font-medium text-strong">{question}</b><p className="text-muted">{answer}</p></li>)}
            </ul>
            <Button look="soft" icon={FiEdit2} busy={copy.isPending} onClick={() => copy.mutate()}>{copy.isPending ? "Getting them ready…" : "Change these questions"}</Button>
          </>
        ))}
      </Loaded>
    </Panel>
  );
}

/** One question to edit, or (without `faq`) an empty one to add. */
function Faq({ faq, refresh }) {
  const saved = { question: faq?.question || "", answer: faq?.answer || "" };
  const [draft, setDraft] = useState(null);
  const value = draft ?? saved;
  const changed = draft !== null && (draft.question !== saved.question || draft.answer !== saved.answer);
  useUnsaved(changed);

  const save = useMutation({
    mutationFn: (data) => (faq ? updateFaq(faq.id, data) : createFaq(data)),
    onSuccess: async () => { await refresh(); setDraft(null); notify.ok(faq ? "The question is saved." : "The question is added."); },
    onError: notify.error,
  });
  const remove = useMutation({ mutationFn: () => deleteFaq(faq.id), onSuccess: () => { refresh(); notify.ok("The question is deleted."); }, onError: notify.error });
  const box = (key) => ({ value: value[key], required: true, onChange: (text) => setDraft({ ...value, [key]: text }) });

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); save.mutate({ question: value.question.trim(), answer: value.answer.trim() }); }}
      className={`grid gap-4 rounded-xl border p-4 lg:grid-cols-[1fr_1.4fr] ${faq ? "border-line" : "border-dashed border-field"}`}
    >
      <Field label={faq ? "Question" : "New question"}><Input maxLength={300} {...box("question")} /></Field>
      <Field label="Answer"><Area rows={3} {...box("answer")} /></Field>
      <div className="flex flex-wrap gap-3 lg:col-span-2">
        {faq
          ? <Button type="submit" look="soft" icon={FiSave} busy={save.isPending} disabled={!changed}>Save</Button>
          : <Button type="submit" look="soft" icon={FiPlus} busy={save.isPending}>Add question</Button>}
        {faq && <Button look="danger" icon={FiTrash2} busy={remove.isPending} onClick={() => { if (window.confirm(`Delete “${faq.question}”? This can't be undone.`)) remove.mutate(); }}>Delete</Button>}
      </div>
    </form>
  );
}
