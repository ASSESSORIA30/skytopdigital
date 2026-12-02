'use client';
import type { ProtoProps } from '../types';

export function FlowPrototype({ copy }: ProtoProps) {
  return <div className="grid min-h-screen place-items-center pt-24 text-3xl">{copy.titleA} {copy.titleB}</div>;
}
