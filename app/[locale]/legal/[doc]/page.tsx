import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSystemPage } from "@/lib/queries/content";
import type { Locale } from "@/lib/i18n-content";
import { CmsArticle, cmsMetadata } from "@/components/site/CmsArticle";

const DOCS = ["privacy-policy", "terms-conditions", "terms-of-use"] as const;
type Doc = (typeof DOCS)[number];

type Props = { params: Promise<{ locale: Locale; doc: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return DOCS.map((doc) => ({ doc }));
}

function isDoc(v: string): v is Doc {
  return (DOCS as readonly string[]).includes(v);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, doc } = await params;
  if (!isDoc(doc)) return {};
  const page = await getSystemPage(doc);
  return page ? cmsMetadata(page, locale, `/legal/${doc}`) : {};
}

export default async function LegalPage({ params }: Props) {
  const { locale, doc } = await params;
  if (!isDoc(doc)) notFound();
  setRequestLocale(locale);
  const page = await getSystemPage(doc);
  if (!page) notFound();
  const t = await getTranslations("footer");
  return <CmsArticle page={page} locale={locale} path={`/legal/${doc}`} crumbs={[{ name: t("legal") }]} showUpdated />;
}
