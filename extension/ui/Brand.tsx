import {Icon} from './Icon'
export function Brand(){
  return <strong className="brand"><img src="/Swiftlet/brand/swiftlet.svg" alt=""/>Swiftlet</strong>
}
export function Welcome({start,panel}:{start:()=>void,panel:boolean}){
  return <main className={panel?'welcome panel':'welcome'}>
    <Brand/>
    <div className="pavilion">
      <img src="/Swiftlet/onboarding/pavilion.webp" alt=""/>
      <svg viewBox="0 0 400 300" aria-hidden>
        <path d="M83 50H137L177 143M337 30H304L281 85M42 266H27L52 200"/>
        {[[177,143],[281,85],[52,200]].map(([cx,cy],i)=><circle key={cx} cx={cx} cy={cy} r="4" style={{animationDelay:i*.5+'s'}}/>)}
      </svg>
      <b>Pay invoices</b><b>Send to contacts</b><b>Share claim links</b>
    </div>
    <div><h1>Send CKB <span>with AI.</span></h1>
    <p>Chat in any language.<br/>Review before you pay.</p></div>
    <button className="primary" onClick={start}>Connect wallet <Icon name="arrow" size={26}/></button>
  </main>
}
