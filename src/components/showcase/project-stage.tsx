import Image from 'next/image';
import type { Locale } from '@/i18n/routing';
import { mediaFor, type Project } from '@/content/portfolio';
import { LaptopFrame, PhoneFrame } from './devices';
import { ProjectVideo } from './project-video';

/**
 * A project on stage: laptop with the real desktop recording (or cover), and a phone with the real
 * mobile recording/screenshot when available. Renders nothing if the project has no real media.
 */
export function ProjectStage({ project, locale, priority = false }: { project: Project; locale: Locale; priority?: boolean }) {
  const m = mediaFor(project.slug);
  if (!m.cover) return null;
  const alt = locale === 'ca' ? `${project.name}: captura del projecte` : `${project.name}: captura del proyecto`;
  return (
    <div className="relative w-full pb-[6%] pr-[9%]">
      <LaptopFrame>
        {m.desktop ? (
          <ProjectVideo video={m.desktop} alt={alt} priority={priority} />
        ) : (
          <Image
            src={m.cover.src}
            alt={alt}
            width={m.cover.width}
            height={m.cover.height}
            priority={priority}
            sizes="(min-width: 1024px) 60vw, 92vw"
            placeholder={m.cover.blur ? 'blur' : 'empty'}
            blurDataURL={m.cover.blur}
            className="h-full w-full object-cover object-top"
          />
        )}
      </LaptopFrame>
      {m.mobile ? (
        <div className="absolute bottom-0 right-0 w-[24%] min-w-24">
          <PhoneFrame screen={`${m.mobile.width} / ${m.mobile.height}`}>
            <ProjectVideo video={m.mobile} alt={locale === 'ca' ? `${project.name}: versió mòbil` : `${project.name}: versión móvil`} />
          </PhoneFrame>
        </div>
      ) : null}
    </div>
  );
}
