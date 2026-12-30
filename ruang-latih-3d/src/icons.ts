const paths:Record<string,string>={
  clip:'<rect x="5" y="5" width="14" height="16" rx="2.6"/><rect x="9" y="3" width="6" height="4" rx="1.4" fill="var(--ink)"/><path d="M9 12h6m-6 4h4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  reset:'<path d="M3.5 5v5h5M4 10a8.5 8.5 0 1 1 .35 5"/>',
  rotate:'<path d="M8 7c-3.6.66-6 2.36-6 4.5 0 2.7 4.4 4.9 10 4.9s10-2.2 10-4.9c0-2.2-2.6-4-6.4-4.6M9.4 13.4l3 3-3 3"/>',
  next:'<path d="m9 5 7 7-7 7"/>',
  down:'<path d="m5 9 7 7 7-7"/>',
  more:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m5 12 4.5 4.5L19 7"/>',
  person:'<circle cx="12" cy="4.5" r="2.1"/><path d="m5 8 7 1 7-1m-7 1v5l-4 7m4-7 4 7"/>',
  bar:'<path d="m3 11 10 10m-9-7-2 2 6 6 2-2M11 3l10 10m-7-9 2-2 6 6-2 2m-8-4-6 6m6 6 6-6"/>',
  dumbbell:'<g transform="rotate(-38 12 12)"><rect x="4" y="6" width="3.5" height="12" rx=".9"/><rect x="16.5" y="6" width="3.5" height="12" rx=".9"/><path d="M7.5 12h9M1.5 10v4m21-4v4"/></g>',
  machine:'<path d="M3 21h18M6 21V3h13v7M6 7h5m-5 4h5m-5 4h5M3 3h8v18m7-10-4 3h8l-4-3Z"/>',
  out:'<path d="M14 4h6v6m0-6L10 14m0-9H5v14h14v-5"/>',
  watch:'<circle cx="12" cy="14" r="7.5"/><path d="M12 10v4l2 1M10 2h4m-2 4V2m6 6 2-2"/>',
  trash:'<path d="M4 6h16m-14 0 1 14h10l1-14M9 6V3h6v3m-5 4v6m4-6v6"/>',
  play:'<path d="m7 5 11 7-11 7z" fill="currentColor"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v.2"/>'
}
export function icon(name:string){
  return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>'
}
export function gearIcon(gear:number){return icon(['','person','dumbbell','machine'][gear])}
