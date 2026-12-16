import {useEffect,useRef} from 'react'

export function Fiber({busy=false}:{busy?:boolean}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=ref.current!.getContext('2d')!
    const reduce=matchMedia('(prefers-reduced-motion: reduce)')
    let frame=0
    function draw(now:number){
      const time=now*(busy?.0024:.00075)
      ctx.clearRect(0,0,800,160)
      ctx.globalCompositeOperation='lighter'
      const spectrum=ctx.createLinearGradient(0,0,800,0)
      ;['#003991','#04dfff','#0060ff','#02abff','#0dfaff','#006eff','#004d92'].forEach((c,i)=>spectrum.addColorStop(i/6,c))
      for(let i=-18;i<=18;i++){
        const k=i/18
        ctx.beginPath()
        for(let x=0;x<=800;x+=4){
          const u=x/800
          const arc=Math.sin(u*Math.PI*3.7+.34*Math.sin(time)+k*2.8)
          const y=80+(36+17*Math.cos(u*13+time+k))*arc*Math.sin(u*3.14+.1)+16*Math.sin(u*20+time*.6+k)+12*k*Math.sin(19*u-time*.8)
          ctx.lineTo(x,y)
        }
        ctx.lineWidth=i===0?2.6:1
        ctx.strokeStyle=i<0?'#0069ff':spectrum
        ctx.globalAlpha=i===0?.95:.42-.25*Math.abs(k)
        ctx.stroke()
        if(i===0){
          ctx.shadowBlur=16
          ctx.shadowColor='#008cff'
          ctx.stroke()
          ctx.setLineDash([19,1100])
          ctx.lineDashOffset=-(time*190%1119)
          ctx.strokeStyle='white'
          ctx.shadowColor='#00ffff'
          ctx.lineCap='round'
          ctx.lineWidth=4
          ctx.stroke()
          ctx.setLineDash([])
          ctx.shadowBlur=0
          ctx.lineCap='butt'
        }
      }
      if(!reduce.matches) frame=requestAnimationFrame(draw)
    }
    function start(){ cancelAnimationFrame(frame); draw(performance.now()) }
    start()
    reduce.addEventListener('change',start)
    return ()=>{cancelAnimationFrame(frame);reduce.removeEventListener('change',start)}
  },[busy])
  return <canvas className="fiber" width="800" height="160" ref={ref} aria-hidden/>
}
