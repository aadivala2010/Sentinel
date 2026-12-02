import { Link } from "react-router-dom";
import { PageShell } from "@/components/site/PageShell";
import { featuredStudy, studies } from "@/content/caseStudies";

export default function CaseStudyIndex() {
  return (
    <PageShell
      wide
      hero={
        <div className="mx-auto max-w-[1440px] px-6 pb-8 pt-14 md:px-10 md:pb-12 md:pt-20">
          <h1 className="max-w-[900px] text-[clamp(2.5rem,5vw,4.4rem)] leading-[1.05] font-medium tracking-[-0.045em]">Floods, observed from space.</h1>
          <p className="mt-5 max-w-[740px] text-[17px] leading-[1.65] text-[#b5c3c8]">Start with a case, inspect the image pair, and see what the result can and cannot tell you.</p>
        </div>
      }
    >
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1.65fr)_minmax(270px,0.75fr)] lg:gap-10">
        <Link to={`/case-studies/${featuredStudy.slug}`} className="group relative grid aspect-[1.45] grid-cols-2 overflow-hidden sm:aspect-[1.8]" aria-label="Explore the Sindh, Pakistan case study">
          <div className="relative overflow-hidden">
            <img src={featuredStudy.images.before} alt="Selected Sindh area before the 2022 floods" loading="eager" width="1200" height="800" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
            <span className="absolute top-4 left-4 bg-[#071118]/90 px-3 py-1.5 text-[13px]">Before</span>
          </div>
          <div className="relative overflow-hidden border-l-2 border-[#e9f0f1]">
            <img src={featuredStudy.images.after} alt="The same Sindh area during the 2022 floods" loading="eager" width="1200" height="800" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
            <span className="absolute top-4 left-4 bg-[#071118]/90 px-3 py-1.5 text-[13px]">After</span>
          </div>
          <span className="absolute inset-x-0 bottom-0 bg-[#071118]/90 px-4 py-3 text-[14px] text-[#e9f0f1]">Sindh, Pakistan · {featuredStudy.eventDate}</span>
        </Link>
        <div className="flex flex-col justify-center">
          <h2 className="text-[clamp(1.8rem,3vw,2.4rem)] leading-tight font-medium tracking-[-0.03em]">Begin in Sindh, Pakistan</h2>
          <p className="mt-4 text-[15px] leading-[1.7] text-[#b5c3c8]">Compare two real Sentinel-2 observations of a selected floodplain. The case shows its measured change, observation coverage, and limitations.</p>
          <Link to={`/case-studies/${featuredStudy.slug}`} className="mt-7 inline-flex min-h-12 w-fit items-center bg-[#41c6ce] px-5 text-[14px] font-semibold text-[#04212b] hover:bg-[#79dce0]">Explore this case <span className="ml-5" aria-hidden="true">↗</span></Link>
          <p className="mt-5 text-[13px] leading-relaxed text-[#aab9c0]">This is one selected window, not the full extent of the 2022 flood.</p>
        </div>
      </div>

      <h2 className="mt-16 text-[22px] font-medium tracking-[-0.02em]">More observations</h2>
      <div className="mt-5 divide-y divide-white/15 border-t border-b border-white/15">
        {studies.slice(1).map(study => (
          <Link key={study.slug} to={`/case-studies/${study.slug}`} className="group grid gap-4 py-5 sm:grid-cols-[180px_minmax(0,1fr)_auto] sm:items-center sm:gap-7">
            <img src={study.images.after} alt="" loading="lazy" width="180" height="112" className="aspect-[16/10] w-full object-cover sm:w-[180px]" />
            <span className="min-w-0">
              <strong className="block text-[20px] font-medium text-[#e9f0f1] group-hover:text-[#8ee2e4]">{study.shortTitle}</strong>
              <span className="mt-1 block text-[14px] text-[#aab9c0]">{study.eventDate} · {study.location}</span>
              {study.status === "unsuitable" && <span className="mt-2 block text-[13px] text-[#fbbf74]">Rejected: insufficient observation coverage</span>}
            </span>
            <span className="hidden text-[22px] text-[#8ee2e4] sm:block" aria-hidden="true">↗</span>
          </Link>
        ))}
      </div>
      <p className="mt-8 max-w-[760px] text-[14px] leading-[1.7] text-[#aab9c0]">These are self-generated estimates from selected areas, not official flood maps. Independent accuracy validation is still pending. The rejected case remains visible so you can see where the method could not support a result.</p>
    </PageShell>
  );
}
