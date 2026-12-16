const paths = {
  panel:'M5 3h14q3 0 3 3v12q0 3-3 3H5q-3 0-3-3V6q0-3 3-3M14 3v18',
  gear:'M10 2h4l.6 2.6 2 .9 2.4-1.1 2.4 3.4-1.9 2.1.2 2.6 2.2 1.7-1.6 3.8-2.9-.3-1.9 1.6-.3 2.7H9l-.5-2.7-2-1.6-2.8.3-1.6-3.8 2.2-1.7.2-2.6-1.9-2.1L5 4.4l2.4 1.1 2-.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  Chat:'M22 11a10 8.4 0 0 1-12 8.2L4 21l1.1-4.1A10 8.4 0 1 1 22 11Z',
  Links:'M10 13a5 5 0 0 0 7 .1l4-4a4.4 4.4 0 0 0-6.2-6.2l-2.3 2.3M14 11a5 5 0 0 0-7-.1l-4 4a4.4 4.4 0 0 0 6.2 6.2l2.3-2.3',
  Activity:'M5 20v-6m7 6V9m7 11V3',
  book:'M5 6q0-3 3-3h11q2 0 2 2v14q0 2-2 2H8q-3 0-3-3ZM3 7h4m-4 5h4m-4 5h4m8-8a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 0 1 2.8 0M11 16q2.5-4 5 0',
  clip:'M20 11 11 20a6 6 0 0 1-8-9l8-8a4.6 4.6 0 0 1 6.5 6.5L10 17a2.6 2.6 0 0 1-3.6-3.6L14 6',
  send:'M2 10 22 2l-8 20-3.6-8.7L18 6l-8.7 6.4Z',
  eye:'M1 12Q12-2 23 12Q12 26 1 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  down:'M5 9l7 7 7-7',arrow:'M3 12h18m-8-8 8 8-8 8',close:'M5 5l14 14M19 5 5 19',
  back:'M21 12H3m8-8-8 8 8 8'
}
export function Icon({name,size=20}:{name:keyof typeof paths,size?:number}){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={name==='send'?'currentColor':'none'} stroke="currentColor" strokeWidth={name==='Activity'?3:1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={paths[name]}/></svg>
}
