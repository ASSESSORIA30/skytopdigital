export interface RevealHeroState {
renderer:'canvas2d'|'fallback';ready:boolean;loading:boolean;locked:boolean;paused:boolean;auto:boolean;revealAll:boolean;
reducedMotion:boolean;intensity:number;error:string|null;coverage:number;fullProgress:number;
}
export interface RevealHero {
setLocked(value:boolean):void;setPaused(value:boolean):void;setAuto(value:boolean):void;
revealAll(value:boolean):void;setIntensity(value:number):void;getState():RevealHeroState;destroy():void;
}
export declare function createRevealHero(canvas:HTMLCanvasElement,options:{
atlasSrc:string;maxDpr?:number;auto?:boolean;intensity?:number;manualOnly?:boolean;onFirstReveal?:()=>void;onState?:(state:RevealHeroState)=>void
}):RevealHero;
