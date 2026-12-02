import type { Locale } from '@/i18n/routing';

/** Control labels that only exist in this prototype (not commercial copy). */
export const ui: Record<Locale, { pause: string; play: string; videoPause: string; videoPlay: string; open: string }> = {
  ca: { pause: 'Atura el moviment', play: 'Reprèn el moviment', videoPause: 'Atura el vídeo', videoPlay: 'Reprodueix el vídeo', open: 'Obre' },
  es: { pause: 'Detén el movimiento', play: 'Reanuda el movimiento', videoPause: 'Detén el vídeo', videoPlay: 'Reproduce el vídeo', open: 'Abre' },
};
