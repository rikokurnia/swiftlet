import type {AppProps} from 'next/app'
import '@fontsource-variable/plus-jakarta-sans/index.css'
import '../styles/base.css'
import '../../shared/entry.css'
import '../../shared/personal.css'
import '../styles/welcome.css'
import '../styles/wallet.css'
import '../styles/dock.css'
import '../styles/chat.css'

export default function Swiftlet({Component,pageProps}:AppProps){
  return <Component {...pageProps}/>
}
